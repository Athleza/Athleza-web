// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

vi.mock("server-only", () => ({}));

const mockGetUser = vi.fn();
const mockRpc = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: vi.fn(async () => ({
    auth: { getUser: mockGetUser },
    rpc: mockRpc,
  })),
}));

import nextConfig from "@/next.config";
import { proxy } from "@/proxy";
import { validatedGroupPostImagePath } from "@/lib/groups/utils";
import { executeModerationAction } from "@/lib/safety/moderation";
import { clientIpFromRequest, consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import {
  isSafeStorageFileName,
  isTrustedSameOriginRequest,
  resolveTrustedAppBaseUrl,
  sanitizeRequestId,
} from "@/lib/safety/request-security";
import { GET as geoResolveGet } from "@/app/api/geo/resolve/route";
import { DELETE as deleteGroupPost } from "@/app/api/groups/posts/[id]/route";
import { resolveSafeFromAddress } from "@/lib/email/resend";

describe("Security Hardening Verification Suite", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.APP_URL = "https://athleza.com";
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test_key";
    mockGetUser.mockResolvedValue({ data: { user: { id: "11111111-1111-4111-8111-111111111111" } }, error: null });
    mockRpc.mockResolvedValue({ data: false, error: null });
  });

  afterEach(() => {
    process.env = { ...originalEnv };
    vi.restoreAllMocks();
  });

  describe("1. CSRF & Cross-Origin Request Guard", () => {
    it("blocks cross-origin POST/PATCH/DELETE requests to /api/* with HTTP 403", async () => {
      for (const method of ["POST", "PATCH", "DELETE"]) {
        const req = new NextRequest("https://athleza.com/api/account", {
          method,
          headers: {
            origin: "https://evil-attacker.example",
            "sec-fetch-site": "cross-site",
          },
        });
        const res = await proxy(req);
        expect(res.status).toBe(403);
      }
    });

    it("blocks null-origin sandboxed iframe POST attempts", () => {
      const req = new Request("https://athleza.com/api/safety/blocks", {
        method: "POST",
        headers: { origin: "null" },
      });
      expect(isTrustedSameOriginRequest(req)).toBe(false);
    });

    it("allows legitimate same-origin mutations", () => {
      const req = new Request("https://athleza.com/api/safety/blocks", {
        method: "POST",
        headers: {
          origin: "https://athleza.com",
          "sec-fetch-site": "same-origin",
        },
      });
      expect(isTrustedSameOriginRequest(req)).toBe(true);
    });
  });

  describe("2. Proxy Fail-Closed & Header Injection Defense", () => {
    it("fails CLOSED with 503 on protected routes when Supabase env vars are missing", async () => {
      delete process.env.NEXT_PUBLIC_SUPABASE_URL;
      delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

      const req = new NextRequest("https://athleza.com/admin", { method: "GET" });
      const res = await proxy(req);
      expect(res.status).toBe(503);
    });

    it("sanitizes malicious x-request-id values containing CRLF or scripts", () => {
      const injected = sanitizeRequestId("abc\r\nX-Injected: 1");
      expect(injected).not.toContain("\r");
      expect(injected).not.toContain("\n");
      expect(injected).toMatch(/^[0-9a-f-]{36}$/i);

      const safe = sanitizeRequestId("req_valid-12345678");
      expect(safe).toBe("req_valid-12345678");
    });
  });

  describe("3. Host Header Poisoning Prevention", () => {
    it("always resolves trusted APP_URL even if request host is forged", () => {
      const forgedRequest = new Request("https://evil.attacker.com/api/auth/forgot-password", {
        method: "POST",
      });
      expect(resolveTrustedAppBaseUrl(forgedRequest)).toBe("https://athleza.com");
    });

    it("falls back safely to https://athleza.com when APP_URL is unset and host is untrusted", () => {
      delete process.env.APP_URL;
      delete process.env.NEXT_PUBLIC_SITE_URL;
      const forgedRequest = new Request("https://evil.attacker.com/api/auth/register", {
        method: "POST",
      });
      expect(resolveTrustedAppBaseUrl(forgedRequest)).toBe("https://athleza.com");
    });
  });

  describe("4. Anti-Spoofing IP Extraction & Rate Limiting", () => {
    it("ignores attacker-spoofed leftmost X-Forwarded-For IP and uses proxy-appended IP", () => {
      const spoofedReq = new Request("https://athleza.com/api/auth/login", {
        headers: {
          "x-forwarded-for": "1.2.3.4, 203.0.113.42",
        },
      });
      expect(clientIpFromRequest(spoofedReq)).toBe("203.0.113.42");
    });

    it("prioritizes trusted platform headers over x-forwarded-for", () => {
      const vercelReq = new Request("https://athleza.com/api/auth/login", {
        headers: {
          "x-forwarded-for": "9.9.9.9",
          "x-vercel-forwarded-for": "198.51.100.77",
        },
      });
      expect(clientIpFromRequest(vercelReq)).toBe("198.51.100.77");
    });

    it("rejects unauthenticated requests to /api/geo/resolve with 401", async () => {
      mockGetUser.mockResolvedValueOnce({ data: { user: null }, error: null });
      const req = new Request("https://athleza.com/api/geo/resolve?city=Toulouse&country=France", {
        headers: { "x-vercel-forwarded-for": "198.51.100.205" },
      });
      const res = await geoResolveGet(req);
      expect(res.status).toBe(401);
    });

    it("enforces rate limits on /api/geo/resolve and blocks flooding with 429", async () => {
      const ip = "198.51.100.201";
      let lastStatus = 200;
      for (let i = 0; i < 31; i += 1) {
        const req = new Request("https://athleza.com/api/geo/resolve?city=Paris&country=France", {
          headers: { "x-vercel-forwarded-for": ip },
        });
        const res = await geoResolveGet(req);
        lastStatus = res.status;
      }
      expect(lastStatus).toBe(429);
    });

    it("blocks repeated requests after edge rate limit threshold", async () => {
      const ns = `test_ns_${Date.now()}`;
      expect(await consumeEdgeRateLimit({ namespace: ns, identifier: "u1", limit: 2, windowSeconds: 60 })).toBe(true);
      expect(await consumeEdgeRateLimit({ namespace: ns, identifier: "u1", limit: 2, windowSeconds: 60 })).toBe(true);
      expect(await consumeEdgeRateLimit({ namespace: ns, identifier: "u1", limit: 2, windowSeconds: 60 })).toBe(false);
    });
  });

  describe("5. Path Traversal & Storage Safety", () => {
    it("rejects traversal, percent-encoding, backslashes, and control chars in filenames", () => {
      expect(isSafeStorageFileName("..")).toBe(false);
      expect(isSafeStorageFileName(".")).toBe(false);
      expect(isSafeStorageFileName("../other.jpg")).toBe(false);
      expect(isSafeStorageFileName("..%2fother.jpg")).toBe(false);
      expect(isSafeStorageFileName("foo\\bar.jpg")).toBe(false);
      expect(isSafeStorageFileName("photo\x00.jpg")).toBe(false);
      expect(isSafeStorageFileName("post-12345_image.webp")).toBe(true);
    });

    it("rejects traversal paths in validatedGroupPostImagePath", () => {
      const uid = "11111111-1111-4111-8111-111111111111";
      const gid = "22222222-2222-4222-8222-222222222222";
      expect(validatedGroupPostImagePath(`${uid}/${gid}/..`, uid, gid)).toBeNull();
      expect(validatedGroupPostImagePath(`${uid}/${gid}/%2e%2e`, uid, gid)).toBeNull();
      expect(validatedGroupPostImagePath(`${uid}/${gid}/photo-1.jpg`, uid, gid)).toBe(`${uid}/${gid}/photo-1.jpg`);
    });

    it("rejects malformed non-UUID postId on DELETE /api/groups/posts/[id] with 404", async () => {
      const req = new Request("https://athleza.com/api/groups/posts/not-a-uuid", { method: "DELETE" });
      const res = await deleteGroupPost(req, { params: Promise.resolve({ id: "not-a-uuid' OR 1=1--" }) });
      expect(res.status).toBe(404);
    });
  });

  describe("6. Admin Privilege Safeguards", () => {
    it("prevents an admin from suspending their own account", async () => {
      const adminId = "11111111-1111-4111-8111-111111111111";
      const result = await executeModerationAction({
        authClient: {} as never,
        adminClient: {} as never,
        adminUser: { id: adminId },
        report: {
          id: "22222222-2222-4222-8222-222222222222",
          target_type: "user",
          target_id: adminId,
        },
        input: {
          reportId: "22222222-2222-4222-8222-222222222222",
          status: "resolved",
          suspendUser: true,
        },
      });
      expect(result.ok).toBe(false);
      expect(result.status).toBe(400);
    });
  });

  describe("7. HTTP Security Headers & Production CSP", () => {
    it("exposes HSTS, DENY frame options, nosniff, COOP, full CSP, and disables X-Powered-By", async () => {
      expect(nextConfig.poweredByHeader).toBe(false);
      const originalNodeEnv = process.env.NODE_ENV;
      (process.env as Record<string, string | undefined>).NODE_ENV = "production";
      try {
        const rules = await nextConfig.headers!();
        const globalRule = rules.find((r) => r.source === "/(.*)");
        expect(globalRule).toBeDefined();
        const headerMap = new Map(globalRule!.headers.map((h) => [h.key.toLowerCase(), h.value]));

        expect(headerMap.get("strict-transport-security")).toContain("max-age=63072000");
        expect(headerMap.get("x-frame-options")).toBe("DENY");
        expect(headerMap.get("x-content-type-options")).toBe("nosniff");
        expect(headerMap.get("cross-origin-opener-policy")).toBe("same-origin");

        const csp = headerMap.get("content-security-policy") ?? "";
        expect(csp).toContain("default-src 'self'");
        expect(csp).toContain("object-src 'none'");
        expect(csp).toContain("base-uri 'self'");
        expect(csp).toContain("form-action 'self'");
        expect(csp).toContain("frame-ancestors 'none'");
        expect(csp).toContain("upgrade-insecure-requests");
        expect(csp).not.toContain("'unsafe-eval'");
        expect(csp).not.toContain("cdn.jsdelivr.net");

        const apiRule = rules.find((r) => r.source === "/api/(.*)");
        expect(apiRule).toBeDefined();
        const apiHeaderMap = new Map(apiRule!.headers.map((h) => [h.key.toLowerCase(), h.value]));
        expect(apiHeaderMap.get("cross-origin-resource-policy")).toBe("same-origin");
      } finally {
        (process.env as Record<string, string | undefined>).NODE_ENV = originalNodeEnv;
      }
    });

    it("falls back to safe default EMAIL_FROM if env contains invalid text, API key, or CRLF", () => {
      expect(resolveSafeFromAddress(undefined)).toBe("Athleza <notifications@athleza.com>");
      expect(resolveSafeFromAddress("re_1234567890abcdef")).toBe("Athleza <notifications@athleza.com>");
      expect(resolveSafeFromAddress("Athleza <notifications@athleza.com>\r\nBcc: evil@attacker.com")).toBe(
        "Athleza <notifications@athleza.com>",
      );
      expect(resolveSafeFromAddress(`"Athleza <notifications@athleza.com>"`)).toBe(
        "Athleza <notifications@athleza.com>",
      );
      expect(resolveSafeFromAddress("hello@athleza.com")).toBe("hello@athleza.com");
    });
  });
});
