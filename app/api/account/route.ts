import { NextResponse } from "next/server";

import {
  cleanupOwnedStorage,
  deletionErrorText,
} from "@/lib/account/deletion";
import { consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";

async function markFailure(
  admin: ReturnType<typeof createSupabaseAdminClient>,
  userId: string,
  error: unknown,
) {
  await admin
    .from("account_deletion_requests")
    .update({ status: "requested", last_error: deletionErrorText(error), updated_at: new Date().toISOString() })
    .eq("user_id", userId);
}

export async function DELETE(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: isSuspended, error: suspensionError } = await supabase.rpc(
    "is_current_user_suspended",
  );
  if (suspensionError) {
    return NextResponse.json({ error: "Account status could not be verified." }, { status: 500 });
  }
  if (isSuspended) {
    return NextResponse.json({ error: "Account suspended." }, { status: 403 });
  }

  const allowed = await consumeEdgeRateLimit({
    namespace: "account_delete_user",
    identifier: user.id,
    limit: 5,
    windowSeconds: 900,
  });
  if (!allowed) {
    return NextResponse.json({ error: "Too many account deletion attempts. Please wait." }, { status: 429 });
  }

  const body = await request.json().catch(() => null) as { confirmation?: string } | null;
  if (body?.confirmation !== "DELETE") return NextResponse.json({ error: "Type DELETE to confirm." }, { status: 400 });

  const admin = createSupabaseAdminClient();
  const now = new Date().toISOString();
  const { data: existingRequest, error: requestError } = await admin
    .from("account_deletion_requests")
    .select("user_id,status,auth_delete_attempts")
    .eq("user_id", user.id)
    .maybeSingle();
  if (requestError) return NextResponse.json({ error: "Deletion request could not be recorded." }, { status: 502 });

  if (!existingRequest) {
    const { error: insertError } = await admin
      .from("account_deletion_requests")
      .insert({ user_id: user.id, status: "requested" });
    if (insertError) return NextResponse.json({ error: "Deletion request could not be recorded." }, { status: 502 });
  }

  const { error: startedError } = await admin
    .from("account_deletion_requests")
    .update({
      status: "auth_delete_started",
      auth_delete_started_at: now,
      auth_delete_attempts: (existingRequest?.auth_delete_attempts ?? 0) + 1,
      last_error: null,
      updated_at: now,
    })
    .eq("user_id", user.id);
  if (startedError) return NextResponse.json({ error: "Deletion workflow could not be started." }, { status: 502 });

  const { error: authDeleteError } = await admin.auth.admin.deleteUser(user.id);
  if (authDeleteError) {
    // A network failure can be ambiguous. Only continue if Auth confirms the
    // user is gone; otherwise leave all content untouched and retry safely.
    const { data: authLookup, error: authLookupError } = await admin.auth.admin.getUserById(user.id);
    if (authLookupError || authLookup.user) {
      await markFailure(admin, user.id, authLookupError ?? authDeleteError);
      return NextResponse.json(
        { error: "Account deletion could not be completed. Your content was not removed.", retryable: true },
        { status: 502 },
      );
    }
  }

  const { error: authRecordedError } = await admin
    .from("account_deletion_requests")
    .update({ status: "auth_deleted", auth_deleted_at: new Date().toISOString(), updated_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (authRecordedError) {
    return NextResponse.json(
      { error: "Authentication was deleted; cleanup is pending administrative retry.", retryable: true },
      { status: 503 },
    );
  }

  const { error: pendingError } = await admin
    .from("account_deletion_requests")
    .update({ status: "storage_cleanup_pending", storage_attempts: 1, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);
  if (pendingError) {
    return NextResponse.json(
      { error: "Authentication was deleted; cleanup is pending administrative retry.", retryable: true },
      { status: 503 },
    );
  }

  const failures = await cleanupOwnedStorage(admin, user.id);
  if (failures.length) {
    await admin
      .from("account_deletion_requests")
      .update({ last_error: JSON.stringify(failures), updated_at: new Date().toISOString() })
      .eq("user_id", user.id);
    return NextResponse.json(
      { deleted: true, cleanupPending: true, cleanupWarnings: failures, retryable: true },
      { status: 207 },
    );
  }

  await admin
    .from("account_deletion_requests")
    .update({ status: "completed", completed_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() })
    .eq("user_id", user.id);
  return NextResponse.json({ deleted: true });
}
