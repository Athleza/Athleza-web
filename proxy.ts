import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

import {
  isTrustedSameOriginRequest,
  sanitizeRequestId,
} from "@/lib/safety/request-security";

const protectedPaths = ["/dashboard", "/discover", "/groups", "/connections", "/messages", "/rooms", "/players", "/profile", "/settings", "/admin"];

export async function proxy(request: NextRequest) {
  const requestHeaders = new Headers(request.headers);
  const id = sanitizeRequestId(request.headers.get("x-request-id"));
  requestHeaders.set("x-request-id", id);

  if (
    request.nextUrl.pathname.startsWith("/api/") &&
    !isTrustedSameOriginRequest(request)
  ) {
    return NextResponse.json(
      { error: "Cross-origin request blocked." },
      { status: 403, headers: { "x-request-id": id } },
    );
  }

  let response = NextResponse.next({ request: { headers: requestHeaders } });
  const isProtectedPath = protectedPaths.some(
    (path) =>
      request.nextUrl.pathname === path ||
      request.nextUrl.pathname.startsWith(`${path}/`),
  );
  if (!isProtectedPath) {
    response.headers.set("x-request-id", id);
    return response;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    return NextResponse.json(
      { error: "Authentication service is temporarily unavailable." },
      { status: 503, headers: { "x-request-id": id } },
    );
  }
  const supabase = createServerClient(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (cookies) => {
        cookies.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request: { headers: requestHeaders } });
        cookies.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) {
    const login = request.nextUrl.clone();
    login.pathname = "/login";
    login.searchParams.set("next", request.nextUrl.pathname);
    return NextResponse.redirect(login);
  }
  response.headers.set("x-request-id", id);
  return response;
}

export const config = { matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"] };
