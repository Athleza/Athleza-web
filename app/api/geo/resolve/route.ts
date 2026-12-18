import { NextResponse } from "next/server";

import { resolveCityCoordinates } from "@/lib/geo/cities";

const cache = new Map<string, { lat: number; lng: number } | null>();

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const city = (searchParams.get("city") ?? "").trim().slice(0, 100);
  const country = (searchParams.get("country") ?? "").trim().slice(0, 100);

  if (!city && !country) {
    return NextResponse.json({ point: null });
  }

  const localPoint = city ? resolveCityCoordinates(city, country) : null;
  if (localPoint) {
    return NextResponse.json({ point: localPoint });
  }

  const key = `${city.toLowerCase()}|${country.toLowerCase()}`;
  if (cache.has(key)) {
    return NextResponse.json({ point: cache.get(key) });
  }

  try {
    const query = [city, country].filter(Boolean).join(", ");
    const url = new URL("https://nominatim.openstreetmap.org/search");
    url.searchParams.set("q", query);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("limit", "1");

    const response = await fetch(url.toString(), {
      headers: {
        "User-Agent": "Spornest/1.0 (https://spornest.com)",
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
      cache.set(key, null);
      return NextResponse.json({ point: null });
    }

    // Always round to ~1.1 km precision for privacy.
    const point = {
      lat: Number(lat.toFixed(2)),
      lng: Number(lng.toFixed(2)),
      isApproximate: true,
    };
    if (cache.size > 500) cache.clear();
    cache.set(key, point);
    return NextResponse.json(
      { point },
      { headers: { "Cache-Control": "public, max-age=86400" } },
    );
  } catch {
    return NextResponse.json({ point: null });
  }
}
