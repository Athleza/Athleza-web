import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ALLOWED_OTP_TYPES = new Set<EmailOtpType>([
  "recovery",
  "signup",
  "magiclink",
  "email",
  "invite",
  "email_change",
]);

function safeRedirectTarget(next: string | null, origin: string) {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return "/dashboard";
  }
  if (/[\x00-\x1f\x7f]/.test(next)) {
    return "/dashboard";
  }
  try {
    const resolved = new URL(next, origin);
    if (resolved.origin !== origin) return "/dashboard";
    return `${resolved.pathname}${resolved.search}${resolved.hash}`;
  } catch {
    return "/dashboard";
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const rawType = url.searchParams.get("type");
  const safeNext = safeRedirectTarget(url.searchParams.get("next"), url.origin);

  const supabase = await createServerSupabaseClient();

  if (tokenHash && rawType && ALLOWED_OTP_TYPES.has(rawType as EmailOtpType)) {
    const { error } = await supabase.auth.verifyOtp({
      token_hash: tokenHash,
      type: rawType as EmailOtpType,
    });
    if (error) {
      return NextResponse.redirect(new URL("/login?authError=expired-link", url.origin));
    }
    return NextResponse.redirect(new URL(safeNext, url.origin));
  }

  if (!code) {
    return NextResponse.redirect(new URL("/login?authError=invalid-link", url.origin));
  }

  const { error } = await supabase.auth.exchangeCodeForSession(code);
  if (error) {
    return NextResponse.redirect(new URL("/login?authError=expired-link", url.origin));
  }
  return NextResponse.redirect(new URL(safeNext, url.origin));
}
