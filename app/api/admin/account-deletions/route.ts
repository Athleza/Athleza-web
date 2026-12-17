import { NextResponse } from "next/server";

import {
  cleanupOwnedStorage,
  deletionErrorText,
} from "@/lib/account/deletion";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { UUID_PATTERN } from "@/lib/safety/validation";

export async function POST(request: Request) {
  const auth = await createServerSupabaseClient();
  const { data: { user } } = await auth.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  const { data: isAdmin, error: adminError } = await auth.rpc("is_current_user_admin");
  if (adminError) return NextResponse.json({ error: "Administrator authorization could not be verified." }, { status: 503 });
  if (!isAdmin) return NextResponse.json({ error: "Administrator access required." }, { status: 403 });

  const body = await request.json().catch(() => null) as { userId?: unknown } | null;
  if (typeof body?.userId !== "string" || !UUID_PATTERN.test(body.userId)) {
    return NextResponse.json({ error: "A valid user id is required." }, { status: 400 });
  }

  const admin = createSupabaseAdminClient();
  const { data: deletion, error: deletionError } = await admin
    .from("account_deletion_requests")
    .select("user_id,status,storage_attempts")
    .eq("user_id", body.userId)
    .maybeSingle();
  if (deletionError) return NextResponse.json({ error: "Deletion request could not be loaded." }, { status: 502 });
  if (!deletion) return NextResponse.json({ error: "Deletion request not found." }, { status: 404 });
  if (deletion.status === "completed") return NextResponse.json({ completed: true });

  const { data: authLookup } = await admin.auth.admin.getUserById(body.userId);
  if (authLookup.user) {
    await admin.from("account_deletion_requests").update({ status: "requested", last_error: "Auth account still exists; cleanup was not attempted.", updated_at: new Date().toISOString() }).eq("user_id", body.userId);
    return NextResponse.json({ error: "Auth account still exists; no content or Storage was removed.", retryable: true }, { status: 409 });
  }

  const { error: pendingError } = await admin
    .from("account_deletion_requests")
    .update({ status: "storage_cleanup_pending", storage_attempts: deletion.storage_attempts + 1, updated_at: new Date().toISOString() })
    .eq("user_id", body.userId);
  if (pendingError) return NextResponse.json({ error: "Cleanup retry could not be recorded." }, { status: 502 });

  const failures = await cleanupOwnedStorage(admin, body.userId);
  if (failures.length) {
    await admin.from("account_deletion_requests").update({ last_error: deletionErrorText(JSON.stringify(failures)), updated_at: new Date().toISOString() }).eq("user_id", body.userId);
    return NextResponse.json({ cleanupPending: true, failures, retryable: true }, { status: 207 });
  }
  await admin.from("account_deletion_requests").update({ status: "completed", completed_at: new Date().toISOString(), last_error: null, updated_at: new Date().toISOString() }).eq("user_id", body.userId);
  return NextResponse.json({ completed: true });
}
