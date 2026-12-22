import { NextResponse } from "next/server";

import { validateEmail } from "@/lib/auth/validation";
import { clientIpFromRequest, consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { resolveTrustedAppBaseUrl } from "@/lib/safety/request-security";
import { createServerSupabaseClient } from "@/lib/supabase/server";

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

  const body = await request.json().catch(() => null) as { email?: unknown } | null;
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
    const supabase = await createServerSupabaseClient();
    await supabase.auth.resetPasswordForEmail(email.value, {
      redirectTo: `${baseUrl}/auth/callback?next=/reset-password`,
    });
  }

  return NextResponse.json({
    message: "If an account exists for that email, a recovery link is on its way.",
  });
}
