import "server-only";

type Bucket = { count: number; resetAt: number };

const buckets = new Map<string, Bucket>();
const MAX_LOCAL_BUCKETS = 10_000;

const VALID_IP_PATTERN = /^[0-9a-fA-F:.]{3,45}$/;

function sanitizeIpCandidate(value: string | null | undefined): string | null {
  if (!value) return null;
  const trimmed = value.trim();
  if (!VALID_IP_PATTERN.test(trimmed)) return null;
  return trimmed.toLowerCase();
}

export function clientIpFromRequest(request: Request): string {
  // Prefer single-value edge/platform headers set by trusted proxies (not spoofable by clients).
  const trustedSingleHeaders = [
    "x-vercel-forwarded-for",
    "cf-connecting-ip",
    "fly-client-ip",
    "x-real-ip",
  ];
  for (const header of trustedSingleHeaders) {
    const raw = request.headers.get(header);
    if (!raw) continue;
    const parts = raw.split(",").map((part) => sanitizeIpCandidate(part)).filter(Boolean) as string[];
    if (parts.length > 0) {
      return parts[parts.length - 1];
    }
  }

  // Fallback to rightmost valid IP in x-forwarded-for (appended by the edge proxy,
  // preventing trivial client spoofing via prepending a random leftmost X-Forwarded-For).
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const parts = forwarded.split(",").map((part) => sanitizeIpCandidate(part)).filter(Boolean) as string[];
    if (parts.length > 0) {
      return parts[parts.length - 1];
    }
  }
  return "unknown";
}

function consumeLocalLimit(key: string, limit: number, windowSeconds: number): boolean {
  const now = Date.now();
  if (buckets.size > MAX_LOCAL_BUCKETS) {
    for (const [entryKey, entry] of buckets) {
      if (entry.resetAt <= now) buckets.delete(entryKey);
    }
  }

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return true;
  }

  if (existing.count >= limit) {
    return false;
  }

  existing.count += 1;
  return true;
}

export async function consumeEdgeRateLimit({
  namespace,
  identifier,
  limit,
  windowSeconds,
}: {
  namespace: string;
  identifier: string;
  limit: number;
  windowSeconds: number;
}): Promise<boolean> {
  const key = `${namespace}:${identifier}`;
  const rateLimitUrl = process.env.RATE_LIMIT_URL;
  const rateLimitToken = process.env.RATE_LIMIT_TOKEN;

  if (rateLimitUrl && rateLimitToken) {
    try {
      const response = await fetch(rateLimitUrl, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${rateLimitToken}`,
        },
        body: JSON.stringify({ key, limit, windowSeconds }),
        signal: AbortSignal.timeout(2000),
      });
      if (response.ok) {
        const result = await response.json().catch(() => null) as { allowed?: boolean } | null;
        if (typeof result?.allowed === "boolean") {
          return result.allowed;
        }
      }
    } catch {
      // Fall back to local sliding-window limit if the external edge store is unreachable.
    }
  }

  return consumeLocalLimit(key, limit, windowSeconds);
}
