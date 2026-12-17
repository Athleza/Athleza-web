import { NextResponse } from "next/server";

import { safeAuthError, validateEmail, validatePassword } from "@/lib/auth/validation";
import { clientIpFromRequest, consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

function isAdultBirthDate(value: string) {
  const match = ISO_DATE_PATTERN.exec(value);
  if (!match) return false;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  if (
    parsed.getUTCFullYear() !== year
    || parsed.getUTCMonth() + 1 !== month
    || parsed.getUTCDate() !== day
  ) {
    return false;
  }

  const today = new Date();
  let age = today.getUTCFullYear() - year;
  const monthDiff = today.getUTCMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && today.getUTCDate() < day)) {
    age -= 1;
  }
  return age >= 18;
}

export async function POST(request: Request) {
  const ip = clientIpFromRequest(request);
  const ipAllowed = await consumeEdgeRateLimit({
    namespace: "auth_register_ip",
    identifier: ip,
    limit: 10,
    windowSeconds: 3600,
  });
  if (!ipAllowed) {
    return NextResponse.json(
      { error: "Too many attempts. Wait a few minutes and try again." },
      { status: 429 },
    );
  }

  const body = await request.json().catch(() => null) as {
    firstName?: unknown;
    lastName?: unknown;
    email?: unknown;
    password?: unknown;
    birthDate?: unknown;
  } | null;

  const firstName = typeof body?.firstName === "string" ? body.firstName.trim() : "";
  const lastName = typeof body?.lastName === "string" ? body.lastName.trim() : "";
  const email = validateEmail(body?.email);
  const password = validatePassword(body?.password);
  const birthDate = typeof body?.birthDate === "string" ? body.birthDate.trim() : "";

  if (!firstName || firstName.length > 100 || !lastName || lastName.length > 100) {
    return NextResponse.json({ error: "Enter your first and last name." }, { status: 400 });
  }
  if (!email.ok) {
    return NextResponse.json({ error: email.error }, { status: 400 });
  }
  if (!password.ok) {
    return NextResponse.json({ error: password.error }, { status: 400 });
  }
  if (!isAdultBirthDate(birthDate)) {
    return NextResponse.json({ error: "You must be at least 18 years old." }, { status: 400 });
  }

  const baseUrl = process.env.APP_URL || new URL(request.url).origin;
  const supabase = await createServerSupabaseClient();
  const { error } = await supabase.auth.signUp({
    email: email.value,
    password: password.value,
    options: {
      emailRedirectTo: `${baseUrl}/auth/callback?next=/dashboard`,
      data: {
        first_name: firstName,
        last_name: lastName,
        birth_date: birthDate,
      },
    },
  });
  if (error) {
    return NextResponse.json({ error: safeAuthError(error.message) }, { status: 400 });
  }

  return NextResponse.json({ created: true }, { status: 201 });
}
