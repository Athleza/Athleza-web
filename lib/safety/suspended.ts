import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";

export async function rejectIfSuspended(
  supabase: SupabaseClient,
  headers?: HeadersInit,
): Promise<NextResponse | null> {
  const { data: isSuspended, error } = await supabase.rpc("is_current_user_suspended");
  if (error) {
    return NextResponse.json(
      { error: "Account status could not be verified." },
      { status: 500, headers },
    );
  }
  if (isSuspended) {
    return NextResponse.json(
      { error: "Account suspended." },
      { status: 403, headers },
    );
  }
  return null;
}
