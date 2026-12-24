import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";

import { dispatchPendingEmailAlerts } from "@/lib/email/dispatch";
import { consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { rejectIfSuspended } from "@/lib/safety/suspended";
import { createServerSupabaseClient } from "@/lib/supabase/server";

function safeSecretEqual(candidate: string, expected: string): boolean {
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}

function isCronAuthorized(request: Request): boolean {
  const expected = process.env.CRON_SECRET?.trim();
  if (!expected) return false;

  const authHeader = request.headers.get("authorization")?.trim() ?? "";
  if (authHeader.toLowerCase().startsWith("bearer ")) {
    const token = authHeader.slice(7).trim();
    if (token && safeSecretEqual(token, expected)) return true;
  }

  const cronHeader = request.headers.get("x-cron-secret")?.trim() ?? "";
  if (cronHeader && safeSecretEqual(cronHeader, expected)) return true;

  return false;
}

export async function GET(request: Request) {
  if (!isCronAuthorized(request)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  const summary = await dispatchPendingEmailAlerts(50);
  return NextResponse.json({ ok: true, ...summary });
}

export async function POST(request: Request) {
  if (isCronAuthorized(request)) {
    const summary = await dispatchPendingEmailAlerts(50);
    return NextResponse.json({ ok: true, ...summary });
  }

  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const suspendedResponse = await rejectIfSuspended(supabase);
  if (suspendedResponse) return suspendedResponse;

  const allowed = await consumeEdgeRateLimit({
    namespace: "email_dispatch_user",
    identifier: authData.user.id,
    limit: 20,
    windowSeconds: 60,
  });
  if (!allowed) {
    return NextResponse.json({ error: "Too many notification dispatch requests." }, { status: 429 });
  }

  const summary = await dispatchPendingEmailAlerts(25);
  return NextResponse.json({ ok: true, ...summary });
}
