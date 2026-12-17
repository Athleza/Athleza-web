import { NextResponse } from "next/server";

import { safeAuthError, validateEmail } from "@/lib/auth/validation";
import { clientIpFromRequest, consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const ipAllowed = await consumeEdgeRateLimit({
    namespace: "auth_login_ip",
    identifier: ip,
    limit: 20,
    windowSeconds: 900,
  });
  if (!ipAllowed) {
    return NextResponse.json(
      { error: "Too many attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null) as { email?: unknown; password?: unknown } | null;
  const email = validateEmail(body?.email);
  const password = typeof body?.password === "string" ? body.password : "";
  if (!email.ok || !password) {
    return NextResponse.json(
      { error: email.ok ? "Email or password is incorrect." : email.error },
      { status: 400 },
    );
  }

  const accountAllowed = await consumeEdgeRateLimit({
    namespace: "auth_login_account",
    identifier: email.value,
    limit: 10,
    windowSeconds: 900,
  });
  if (!accountAllowed) {
    return NextResponse.json(
      { error: "Too many attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.value,
    password,
  });
  if (error) {
    return NextResponse.json(
      { error: safeAuthError(error.message) },
      { status: 401 },
    );
  }

  return NextResponse.json({ authenticated: true });
}
