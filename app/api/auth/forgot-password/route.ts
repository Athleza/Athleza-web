import { NextResponse } from "next/server";

import { validateEmail } from "@/lib/auth/validation";
import { isEmailProviderConfigured, sendTransactionalEmail } from "@/lib/email/resend";
import { renderPasswordRecoveryEmail } from "@/lib/email/templates";
import { clientIpFromRequest, consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { resolveTrustedAppBaseUrl } from "@/lib/safety/request-security";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function fallbackLanguagesFromRequest(request: Request): string[] {
  const accept = request.headers.get("accept-language") ?? "";
  return accept
    .split(",")
    .map((part) => part.split(";")[0]?.trim())
    .filter((entry): entry is string => Boolean(entry))
    .slice(0, 3);
}

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const ipAllowed = await consumeEdgeRateLimit({
    namespace: "auth_recovery_ip",
    identifier: ip,
    limit: 10,
    windowSeconds: 900,
  });
  if (!ipAllowed) {
    return NextResponse.json(
      { error: "Too many attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const body = (await request.json().catch(() => null)) as { email?: unknown } | null;
  const email = validateEmail(body?.email);
  if (!email.ok) {
    return NextResponse.json({ error: email.error }, { status: 400 });
  }

  const accountAllowed = await consumeEdgeRateLimit({
    namespace: "auth_recovery_account",
    identifier: email.value,
    limit: 5,
    windowSeconds: 900,
  });

  if (accountAllowed) {
    const baseUrl = resolveTrustedAppBaseUrl(request);
    let deliveredViaResend = false;

    if (isEmailProviderConfigured()) {
      try {
        const admin = createSupabaseAdminClient();
        const { data: linkData, error: linkError } = await admin.auth.admin.generateLink({
          type: "recovery",
          email: email.value,
          options: {
            redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
          },
        });

        const hashedToken = linkData?.properties?.hashed_token;
        if (!linkError && hashedToken) {
          const resetUrl = `${baseUrl}/auth/callback?token_hash=${encodeURIComponent(hashedToken)}&type=recovery&next=%2Freset-password`;
          const userMeta = linkData.user?.user_metadata as { first_name?: string } | undefined;
          let recipientName = userMeta?.first_name ?? null;
          let recipientLanguages = fallbackLanguagesFromRequest(request);

          if (linkData.user?.id) {
            const { data: profile } = await admin
              .from("profiles")
              .select("display_name, languages")
              .eq("id", linkData.user.id)
              .maybeSingle();
            if (profile?.display_name) recipientName = profile.display_name;
            if (Array.isArray(profile?.languages) && profile.languages.length > 0) {
              recipientLanguages = profile.languages as string[];
            }
          }

          const rendered = renderPasswordRecoveryEmail({
            recipientName,
            recipientLanguages,
            resetUrl,
          });
          const sendResult = await sendTransactionalEmail({
            to: email.value,
            subject: rendered.subject,
            html: rendered.html,
            text: rendered.text,
          });
          deliveredViaResend = sendResult.ok;
        } else if (linkError) {
          // Do not reveal whether the account exists; only fall back on non-user-missing errors.
          const msg = linkError.message?.toLowerCase() ?? "";
          if (msg.includes("user not found") || msg.includes("not found")) {
            deliveredViaResend = true;
          }
        }
      } catch {
        deliveredViaResend = false;
      }
    }

    if (!deliveredViaResend) {
      const supabase = await createServerSupabaseClient();
      await supabase.auth.resetPasswordForEmail(email.value, {
        redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
      });
    }
  }

  return NextResponse.json({
    message: "If an account exists for that email, a recovery link is on its way.",
  });
}
