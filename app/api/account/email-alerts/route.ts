import { NextResponse } from "next/server";

import { consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { rejectIfSuspended } from "@/lib/safety/suspended";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export type EmailAlertPreferences = {
  email_connection_requests: boolean;
  email_connection_accepted: boolean;
  email_matching_groups: boolean;
  email_group_sessions: boolean;
  email_direct_messages: boolean;
};

const DEFAULT_PREFERENCES: EmailAlertPreferences = {
  email_connection_requests: true,
  email_connection_accepted: true,
  email_matching_groups: true,
  email_group_sessions: true,
  email_direct_messages: true,
};

const PREFERENCE_KEYS: Array<keyof EmailAlertPreferences> = [
  "email_connection_requests",
  "email_connection_accepted",
  "email_matching_groups",
  "email_group_sessions",
  "email_direct_messages",
];

function isMissingTableError(code?: string | null): boolean {
  return code === "42P01" || code === "PGRST205";
}

export async function GET() {
  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const suspendedResponse = await rejectIfSuspended(supabase);
  if (suspendedResponse) return suspendedResponse;

  const { data, error } = await supabase
    .from("email_alert_preferences")
    .select(PREFERENCE_KEYS.join(", "))
    .eq("user_id", authData.user.id)
    .maybeSingle();

  if (error) {
    if (isMissingTableError(error.code)) {
      return NextResponse.json({
        preferences: DEFAULT_PREFERENCES,
        migrated: false,
      });
    }
    return NextResponse.json(
      { error: "Email alert preferences could not be loaded." },
      { status: 500 },
    );
  }

  const record = data as Partial<EmailAlertPreferences> | null;
  const preferences: EmailAlertPreferences = {
    email_connection_requests:
      typeof record?.email_connection_requests === "boolean"
        ? record.email_connection_requests
        : DEFAULT_PREFERENCES.email_connection_requests,
    email_connection_accepted:
      typeof record?.email_connection_accepted === "boolean"
        ? record.email_connection_accepted
        : DEFAULT_PREFERENCES.email_connection_accepted,
    email_matching_groups:
      typeof record?.email_matching_groups === "boolean"
        ? record.email_matching_groups
        : DEFAULT_PREFERENCES.email_matching_groups,
    email_group_sessions:
      typeof record?.email_group_sessions === "boolean"
        ? record.email_group_sessions
        : DEFAULT_PREFERENCES.email_group_sessions,
    email_direct_messages:
      typeof record?.email_direct_messages === "boolean"
        ? record.email_direct_messages
        : DEFAULT_PREFERENCES.email_direct_messages,
  };

  return NextResponse.json({ preferences, migrated: true });
}

export async function PUT(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const suspendedResponse = await rejectIfSuspended(supabase);
  if (suspendedResponse) return suspendedResponse;

  const allowed = await consumeEdgeRateLimit({
    namespace: "email_alert_prefs_user",
    identifier: authData.user.id,
    limit: 30,
    windowSeconds: 300,
  });
  if (!allowed) {
    return NextResponse.json({ error: "Too many preference updates. Try again shortly." }, { status: 429 });
  }

  let input: unknown;
  try {
    input = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }

  if (typeof input !== "object" || input === null) {
    return NextResponse.json({ error: "Invalid preferences object." }, { status: 400 });
  }

  const payload = input as Record<string, unknown>;
  const nextPreferences: EmailAlertPreferences = { ...DEFAULT_PREFERENCES };

  for (const key of PREFERENCE_KEYS) {
    if (key in payload) {
      if (typeof payload[key] !== "boolean") {
        return NextResponse.json({ error: `Field ${key} must be a boolean.` }, { status: 400 });
      }
      nextPreferences[key] = payload[key] as boolean;
    }
  }

  const { error } = await supabase
    .from("email_alert_preferences")
    .upsert(
      {
        user_id: authData.user.id,
        ...nextPreferences,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

  if (error) {
    if (isMissingTableError(error.code)) {
      return NextResponse.json(
        { error: "Email preferences migration is pending in Supabase." },
        { status: 503 },
      );
    }
    return NextResponse.json(
      { error: "Email alert preferences could not be saved." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, preferences: nextPreferences });
}
