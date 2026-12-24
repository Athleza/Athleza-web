import { NextResponse } from "next/server";

import { resolveCityCoordinates } from "@/lib/geo/cities";
import { clientIpFromRequest, consumeEdgeRateLimit } from "@/lib/safety/rate-limit";
import { rejectIfSuspended } from "@/lib/safety/suspended";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type GeoPointResult = { lat: number; lng: number; isApproximate: true };
type ReverseCityResult = {
  city: string | null;
  country: string | null;
  point: GeoPointResult;
};

const forwardCache = new Map<string, GeoPointResult | null>();
const reverseCache = new Map<string, ReverseCityResult>();

function sanitizeGeoText(value: string | null): string {
  return (value ?? "").replace(/[\x00-\x1f\x7f<>]/g, "").trim().slice(0, 100);
}

export async function GET(request: Request) {
  const ip = clientIpFromRequest(request);
  const allowed = await consumeEdgeRateLimit({
    namespace: "geo_resolve_ip",
    identifier: ip,
    limit: 30,
    windowSeconds: 600,
  });
  if (!allowed) {
    return NextResponse.json(
      { error: "Too many location lookups. Please wait a few minutes." },
      { status: 429 },
    );
  }

  const supabase = await createServerSupabaseClient();
  const { data: authData, error: authError } = await supabase.auth.getUser();
  if (authError || !authData.user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }
  const suspendedResponse = await rejectIfSuspended(supabase);
  if (suspendedResponse) return suspendedResponse;

  const { searchParams } = new URL(request.url);
  const latParam = searchParams.get("lat");
  const lngParam = searchParams.get("lng");

  if (latParam !== null && lngParam !== null) {
    const rawLat = Number(latParam);
    const rawLng = Number(lngParam);
    if (
      !Number.isFinite(rawLat) ||
      !Number.isFinite(rawLng) ||
      rawLat < -90 ||
      rawLat > 90 ||
      rawLng < -180 ||
      rawLng > 180
    ) {
      return NextResponse.json({ point: null, city: null, country: null });
    }

    const point: GeoPointResult = {
      lat: Number(rawLat.toFixed(2)),
      lng: Number(rawLng.toFixed(2)),
      isApproximate: true,
    };
    const key = `${point.lat},${point.lng}`;
    if (reverseCache.has(key)) {
      return NextResponse.json(reverseCache.get(key));
    }

    try {
      const url = new URL("https://nominatim.openstreetmap.org/reverse");
      url.searchParams.set("lat", String(point.lat));
      url.searchParams.set("lon", String(point.lng));
      url.searchParams.set("format", "jsonv2");
      url.searchParams.set("zoom", "10");

      const res = await fetch(url.toString(), {
        headers: {
          "User-Agent": "Athleza/1.0 (https://athleza.com)",
          "Accept-Language": "en",
        },
        signal: AbortSignal.timeout(3500),
      });

      if (!res.ok) {
        return NextResponse.json({ point, city: null, country: null });
      }

      const data = (await res.json()) as {
        address?: {
          city?: string;
          town?: string;
          village?: string;
          municipality?: string;
          county?: string;
          country?: string;
        };
      };
      const addr = data.address ?? {};
      const city =
        addr.city ?? addr.town ?? addr.village ?? addr.municipality ?? addr.county ?? null;
      const country = addr.country ?? null;
      const payload: ReverseCityResult = { point, city, country };
      if (reverseCache.size > 500) reverseCache.clear();
      reverseCache.set(key, payload);
      return NextResponse.json(payload, {
        headers: { "Cache-Control": "public, max-age=86400" },
      });
    } catch {
      return NextResponse.json({ point, city: null, country: null });
    }
  }

  const city = sanitizeGeoText(searchParams.get("city"));
  const country = sanitizeGeoText(searchParams.get("country"));

  if (!city && !country) {
    return NextResponse.json({ point: null });
  }

  const localPoint = city ? resolveCityCoordinates(city, country) : null;
  if (localPoint) {
    return NextResponse.json({ point: localPoint });
  }

  const key = `${city.toLowerCase()}|${country.toLowerCase()}`;
  if (forwardCache.has(key)) {
    return NextResponse.json({ point: forwardCache.get(key) });
  }

  try {
    const query = [city, country].filter(Boolean).join(", ");
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "Athleza/1.0 (https://athleza.com)",
        "Accept-Language": "en",
      },
      signal: AbortSignal.timeout(3500),
    });

    if (!response.ok) {
      return NextResponse.json({ point: null });
    }

    const results = (await response.json()) as Array<{ lat?: string; lon?: string }>;
    const first = results[0];
    const lat = Number(first?.lat);
    const lng = Number(first?.lon);

    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      forwardCache.set(key, null);
      return NextResponse.json({ point: null });
    }

    const point: GeoPointResult = {
      lat: Number(lat.toFixed(2)),
      lng: Number(lng.toFixed(2)),
      isApproximate: true,
    };
    if (forwardCache.size > 500) forwardCache.clear();
    forwardCache.set(key, point);
    return NextResponse.json(
      { point },
      { headers: { "Cache-Control": "public, max-age=86400" } },
    );
  } catch {
    return NextResponse.json({ point: null });
  }
}
