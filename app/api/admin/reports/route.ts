import { NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { executeModerationAction } from "@/lib/safety/moderation";
import { UUID_PATTERN } from "@/lib/safety/validation";
import { MEMBER_FALLBACK_NAME } from "@/lib/site-config";

async function authorize() {
  const supabase = await createServerSupabaseClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { response: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };
  const { data: isAdmin, error } = await supabase.rpc("is_current_user_admin");
  if (error) return { response: NextResponse.json({ error: "Administrator authorization could not be verified." }, { status: 503 }) };
  if (!isAdmin) return { response: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };
  return { supabase, user };
}

export async function GET(request: Request) {
  const auth = await authorize();
  if ("response" in auth) return auth.response;
  const params = new URL(request.url).searchParams;
  const status = params.get("status") ?? "unresolved";
  const targetType = params.get("targetType");
  if (!["unresolved", "reviewing", "resolved", "dismissed"].includes(status)) {
    return NextResponse.json({ error: "Invalid report status." }, { status: 400 });
  }
  if (targetType && !["user", "group", "post", "comment", "message"].includes(targetType)) {
    return NextResponse.json({ error: "Invalid report target." }, { status: 400 });
  }
  const rawPage = Number(params.get("page") ?? 1);
  const page = Number.isFinite(rawPage) ? Math.min(Math.max(Math.trunc(rawPage), 1), 1000) : 1;
  const pageSize = 25;
  let query = auth.supabase.from("reports").select("id,reporter_id,target_type,target_id,reason,details,status,moderation_note,reviewed_at,created_at", { count: "exact" }).eq("status", status).order("created_at", { ascending: false }).range((page - 1) * pageSize, page * pageSize - 1);
  if (targetType) query = query.eq("target_type", targetType);
  const { data, error, count } = await query;
  if (error) return NextResponse.json({ error: "Reports could not be loaded." }, { status: 500 });
  const reportIds = (data ?? []).map((report) => report.id);
  const admin = createSupabaseAdminClient();
  const targetIds = (type: string) => (data ?? [])
    .filter((report) => report.target_type === type)
    .map((report) => report.target_id);
  const [users, groups, posts, comments, messages] = await Promise.all([
    targetIds("user").length ? admin.from("profiles").select("id,display_name").in("id", targetIds("user")) : Promise.resolve({ data: [] }),
    targetIds("group").length ? admin.from("groups").select("id,name").in("id", targetIds("group")) : Promise.resolve({ data: [] }),
    targetIds("post").length ? admin.from("group_posts").select("id,content").in("id", targetIds("post")) : Promise.resolve({ data: [] }),
    targetIds("comment").length ? admin.from("group_post_comments").select("id,content").in("id", targetIds("comment")) : Promise.resolve({ data: [] }),
    targetIds("message").length ? admin.from("messages").select("id,content").in("id", targetIds("message")) : Promise.resolve({ data: [] }),
  ]);
  if ([users, groups, posts, comments, messages].some((result) => "error" in result && result.error)) {
    return NextResponse.json({ error: "Report context could not be loaded." }, { status: 500 });
  }
  const contextById = new Map<string, string>();
  for (const profile of users.data ?? []) contextById.set(profile.id, profile.display_name || MEMBER_FALLBACK_NAME);
  for (const group of groups.data ?? []) contextById.set(group.id, group.name);
  for (const item of [...(posts.data ?? []), ...(comments.data ?? []), ...(messages.data ?? [])]) {
    contextById.set(item.id, item.content.slice(0, 240));
  }
  const { data: actions, error: actionsError } = reportIds.length
    ? await auth.supabase.from("moderation_actions").select("id,report_id,action,note,created_at").in("report_id", reportIds).order("created_at", { ascending: false })
    : { data: [], error: null };
  if (actionsError) return NextResponse.json({ error: "Moderation history could not be loaded." }, { status: 500 });
  return NextResponse.json({
    reports: (data ?? []).map((report) => ({
      ...report,
      target_context: contextById.get(report.target_id) ?? null,
      history: (actions ?? []).filter((action) => action.report_id === report.id),
    })),
    count: count ?? 0,
    page,
    pageSize,
  });
}

export async function PATCH(request: Request) {
  const auth = await authorize();
  if ("response" in auth) return auth.response;
  const input = await request.json().catch(() => null) as { reportId?: unknown; status?: unknown; note?: unknown; contentAction?: unknown; suspendUser?: unknown; restoreUser?: unknown } | null;
  const noteIsValid = input?.note === undefined || (typeof input.note === "string" && input.note.length <= 2000);
  const contentAction = input?.contentAction === "remove" ? "remove" : undefined;
  const contentActionIsValid = input?.contentAction === undefined || contentAction === "remove";
  const suspendUser = input?.suspendUser === true;
  const restoreUser = input?.restoreUser === true;
  const requestedActions = Number(Boolean(contentAction)) + Number(suspendUser) + Number(restoreUser);
  if (
    typeof input?.reportId !== "string"
    || !UUID_PATTERN.test(input.reportId)
    || typeof input.status !== "string"
    || !["reviewing", "resolved", "dismissed"].includes(input.status)
    || !noteIsValid
    || !contentActionIsValid
    || requestedActions > 1
  ) {
    return NextResponse.json({ error: "Invalid moderation update." }, { status: 400 });
  }
  const { data: report, error: reportError } = await auth.supabase.from("reports").select("id,target_type,target_id").eq("id", input.reportId).single();
  if (reportError && reportError.code !== "PGRST116") return NextResponse.json({ error: "Report could not be loaded." }, { status: 500 });
  if (!report) return NextResponse.json({ error: "Report not found." }, { status: 404 });
  const admin = createSupabaseAdminClient();

  const result = await executeModerationAction({
    authClient: auth.supabase,
    adminClient: admin,
    adminUser: auth.user,
    report,
    input: {
      reportId: input.reportId,
      status: input.status,
      note: typeof input.note === "string" ? input.note : undefined,
      contentAction,
      suspendUser,
      restoreUser,
    },
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.error, retryable: "retryable" in result ? result.retryable : undefined },
      { status: result.status },
    );
  }

  return NextResponse.json({ updated: true });
}
