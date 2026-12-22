import "server-only";

const SAFE_STORAGE_FILENAME_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,179}$/;
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

function normalizeOrigin(value: string | null | undefined): string | null {
  if (!value) return null;
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") return null;
    return parsed.origin.toLowerCase();
  } catch {
    return null;
  }
}

export function getAllowedAppOrigins(request?: Request): Set<string> {
  const allowed = new Set<string>();
  const configured = [
    process.env.APP_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : null,
  ];

  for (const candidate of configured) {
    const normalized = normalizeOrigin(candidate);
    if (normalized) allowed.add(normalized);
  }

  if (request) {
    const requestOrigin = normalizeOrigin(request.url);
    if (requestOrigin) {
      const host = new URL(requestOrigin).hostname;
      const isLocal = host === "localhost" || host === "127.0.0.1";
      if (isLocal || allowed.size === 0 || allowed.has(requestOrigin)) {
        allowed.add(requestOrigin);
      }
    }
  }

  return allowed;
}

/**
 * Resolves a trusted base URL for outbound auth links (signup confirmation,
 * password recovery) so Host/X-Forwarded-Host spoofing cannot poison links.
 */
export function resolveTrustedAppBaseUrl(request: Request): string {
  const configured =
    normalizeOrigin(process.env.APP_URL) ??
    normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);
  if (configured) return configured;

  const requestOrigin = normalizeOrigin(request.url);
  if (requestOrigin) {
    const hostname = new URL(requestOrigin).hostname;
    if (
      hostname === "localhost" ||
      hostname === "127.0.0.1" ||
      hostname === "athleza.com" ||
      hostname.endsWith(".athleza.com")
    ) {
      return requestOrigin;
    }
  }

  return "https://athleza.com";
}

/**
 * Defense-in-depth CSRF / cross-origin guard for mutating API requests.
 * Checks Fetch Metadata (`Sec-Fetch-Site`) and `Origin` / `Referer` against
 * trusted application origins.
 */
export function isTrustedSameOriginRequest(request: Request): boolean {
  if (!MUTATING_METHODS.has(request.method.toUpperCase())) {
    return true;
  }

  const fetchSite = request.headers.get("sec-fetch-site")?.trim().toLowerCase();
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site" && fetchSite !== "none") {
    return false;
  }

  const allowedOrigins = getAllowedAppOrigins(request);
  const originHeader = request.headers.get("origin");

  if (originHeader) {
    if (originHeader === "null") return false;
    const normalizedOrigin = normalizeOrigin(originHeader);
    if (!normalizedOrigin) return false;
    return allowedOrigins.has(normalizedOrigin);
  }

  const refererHeader = request.headers.get("referer");
  if (refererHeader) {
    const normalizedReferer = normalizeOrigin(refererHeader);
    if (!normalizedReferer) return false;
    return allowedOrigins.has(normalizedReferer);
  }

  // Allow non-browser / server-to-server calls that omit Origin & Referer
  // unless Fetch Metadata flagged them as cross-site (handled above).
  return true;
}

/**
 * Strict storage object filename validation to block path traversal (`..`,
 * `%2e`, backslashes, control chars, or nested slashes) before privileged
 * Service-Role Storage operations.
 */
export function isSafeStorageFileName(filename: string): boolean {
  if (!filename || filename === "." || filename === "..") return false;
  if (filename.includes("..") || filename.includes("/") || filename.includes("\\") || filename.includes("%")) {
    return false;
  }
  if (/[\x00-\x1f\x7f]/.test(filename)) return false;
  return SAFE_STORAGE_FILENAME_PATTERN.test(filename);
}

/**
 * Bounds and sanitizes correlation request IDs to prevent header injection
 * or log flooding.
 */
export function sanitizeRequestId(raw: string | null): string {
  if (!raw) return crypto.randomUUID();
  const trimmed = raw.trim();
  if (/^[a-zA-Z0-9._-]{8,128}$/.test(trimmed)) {
    return trimmed;
  }
  return crypto.randomUUID();
}
