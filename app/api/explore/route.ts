import { NextResponse } from "next/server";

import { clientIpFromRequest, consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import type { PublicGroupPreview } from "@/lib/sessions/types";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const ip = clientIpFromRequest(request);
  const allowed = await consumeEdgeRateLimit({
    namespace: "public_explore_ip",
    identifier: ip,
    limit: 60,
    windowSeconds: 300,
  });
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many requests. Please try again shortly.", groups: [] },
      { status: 429 },
    );
  }

  const { searchParams } = new URL(request.url);
  const requestedLimit = Number(searchParams.get("limit") ?? 24);
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.trunc(requestedLimit), 1), 36)
    : 24;

  const supabase = await createServerSupabaseClient();
  const { data, error } = await supabase.rpc("list_public_groups_preview", {
    page_limit: limit,
  });

  if (error || !Array.isArray(data)) {
    return NextResponse.json({ groups: [] });
  }

  const groups: PublicGroupPreview[] = data.map((row) => ({
    id: String(row.id ?? ""),
    slug: String(row.slug ?? ""),
    name: String(row.name ?? ""),
    description: String(row.description ?? ""),
    sport: String(row.sport ?? ""),
    city: row.city ? String(row.city) : null,
    country: String(row.country ?? ""),
    member_count: Number(row.member_count ?? 0),
    last_activity_at: String(row.last_activity_at ?? new Date().toISOString()),
  }));

  return NextResponse.json(
    { groups },
    {
      headers: {
        "Cache-Control": "public, max-age=60, s-maxage=120",
      },
    },
  );
}
