import { NextResponse } from "next/server";
import { consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { validateReportInput } from "@/lib/safety/validation";

export async function POST(request: Request) {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Authentication required." }, { status: 401 });

  const { data: isSuspended, error: suspensionError } = await supabase.rpc("is_current_user_suspended");
  if (suspensionError) return NextResponse.json({ error: "Account status could not be verified." }, { status: 500 });
  if (isSuspended) return NextResponse.json({ error: "Account suspended." }, { status: 403 });

  const allowed = await consumeEdgeRateLimit({ namespace: "safety_report_user", identifier: user.id, limit: 15, windowSeconds: 900 });
  if (!allowed) return NextResponse.json({ error: "Report limit reached. Try again later." }, { status: 429 });

  const validation = validateReportInput(await request.json().catch(() => null));
  if (!validation.ok) return NextResponse.json({ error: validation.error }, { status: 400 });

  if (validation.value.target_type === "user") {
    if (validation.value.target_id === user.id) {
      return NextResponse.json({ error: "You cannot report yourself." }, { status: 400 });
    }
    const admin = createSupabaseAdminClient();
    const { data: targetUser, error: targetError } = await admin
      .from("profiles")
      .select("id")
      .eq("id", validation.value.target_id)
      .maybeSingle();
    if (targetError) return NextResponse.json({ error: "Report target could not be verified." }, { status: 500 });
    if (!targetUser) return NextResponse.json({ error: "The reported item is unavailable." }, { status: 404 });
  } else {
    const targets = {
      group: ["groups", "id"],
      post: ["group_posts", "id"],
      comment: ["group_post_comments", "id"],
      message: ["messages", "id"],
    } as const;
    const [table, column] = targets[validation.value.target_type];
    const { data: target } = await supabase.from(table).select(column).eq(column, validation.value.target_id).maybeSingle();
    if (!target) return NextResponse.json({ error: "The reported item is unavailable." }, { status: 404 });
  }

  const { error } = await supabase.from("reports").insert({ ...validation.value, reporter_id: user.id });
  if (error?.code === "23505") return NextResponse.json({ error: "You already have an open report for this item." }, { status: 409 });
  if (error?.code === "P0001") return NextResponse.json({ error: "Report limit reached. Try again later." }, { status: 429 });
  if (error?.code === "42501") return NextResponse.json({ error: "Report could not be submitted." }, { status: 403 });
  if (error) return NextResponse.json({ error: "Report could not be submitted." }, { status: 400 });
  return NextResponse.json({ reported: true }, { status: 201 });
}
