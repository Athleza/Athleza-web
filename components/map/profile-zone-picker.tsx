"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type LType from "leaflet";
import { LocateFixed, MapPin, ShieldCheck } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";

import "leaflet/dist/leaflet.css";

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";

type ProfileZonePickerProps = {
  latitude: number | null;
  longitude: number | null;
  searchRadiusKm: number;
  onSelectZone: (next: {
    lat: number;
    lng: number;
    city?: string | null;
    country?: string | null;
  }) => void;
};

export function ProfileZonePicker({
  latitude,
  longitude,
  searchRadiusKm,
  onSelectZone,
}: ProfileZonePickerProps) {
  const { engagement } = useI18n();
  const m = engagement.map;
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState("");
  const [mapReady, setMapReady] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerGroupRef = useRef<LType.LayerGroup | null>(null);
  const onSelectRef = useRef(onSelectZone);

  useEffect(() => {
    onSelectRef.current = onSelectZone;
  }, [onSelectZone]);

  const applyCoordinates = useCallback(async (rawLat: number, rawLng: number) => {
    const roundedLat = Number(rawLat.toFixed(2));
    const roundedLng = Number(rawLng.toFixed(2));

    let city: string | null | undefined;
    let country: string | null | undefined;

    try {
      const res = await fetch(
        `/api/geo/resolve?lat=${encodeURIComponent(roundedLat)}&lng=${encodeURIComponent(roundedLng)}`,
      );
      const data = (await res.json().catch(() => null)) as {
        city?: string | null;
        country?: string | null;
      } | null;
      city = data?.city;
      country = data?.country;
    } catch {
      // Keep coordinates even if reverse lookup fails.
    }

    onSelectRef.current({
      lat: roundedLat,
      lng: roundedLng,
      city,
      country,
    });
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      leafletRef.current = L;
      const startLat = latitude ?? 48.86;
      const startLng = longitude ?? 2.35;
      const startZoom = latitude !== null && longitude !== null ? 11 : 5;

      const map = L.map(containerRef.current, {
        center: [startLat, startLng],
        zoom: startZoom,
        minZoom: 2,
        maxZoom: 13,
        zoomControl: true,
      });

      L.tileLayer(OSM_TILE_URL, {
        maxZoom: 13,
        attribution: "&copy; OpenStreetMap contributors",
      }).addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      map.on("click", (event: LType.LeafletMouseEvent) => {
        setGeoError("");
        void applyCoordinates(event.latlng.lat, event.latlng.lng);
      });

      window.requestAnimationFrame(() => {
        if (!cancelled) {
          map.invalidateSize();
          setMapReady(true);
        }
      });

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver(() => map.invalidateSize());
        resizeObserver.observe(containerRef.current);
      }
    }

    void initMap();

    return () => {
      cancelled = true;
      resizeObserver?.disconnect();
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
      }
      layerGroupRef.current = null;
      setMapReady(false);
    };
  }, [applyCoordinates]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const group = layerGroupRef.current;
    if (!map || !L || !group || !mapReady) return;

    group.clearLayers();
    if (latitude === null || longitude === null) return;

    L.circle([latitude, longitude], {
      radius: Math.max(1000, searchRadiusKm * 1000),
      color: "#38bdf8",
      weight: 1.25,
      opacity: 0.45,
      fill: false,
      dashArray: "5 5",
    }).addTo(group);

    L.circle([latitude, longitude], {
      radius: 1500,
      color: "#a3e635",
      weight: 2,
      opacity: 0.9,
      fillColor: "#a3e635",
      fillOpacity: 0.18,
    }).addTo(group);

    L.circleMarker([latitude, longitude], {
      radius: 7,
      color: "#020617",
      weight: 2,
      fillColor: "#bef264",
      fillOpacity: 1,
    })
      .bindTooltip(m.yourZone, {
        direction: "top",
        offset: [0, -8],
        className: "spornest-map-tooltip",
      })
      .addTo(group);
  }, [latitude, longitude, m.yourZone, mapReady, searchRadiusKm]);

  function handleLocateMe() {
    if (typeof navigator === "undefined" || !("geolocation" in navigator)) {
      setGeoError(m.locationBlocked);
      return;
    }

    setIsLocating(true);
    setGeoError("");

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude: rawLat, longitude: rawLng } = position.coords;
        await applyCoordinates(rawLat, rawLng);
        mapRef.current?.flyTo([Number(rawLat.toFixed(2)), Number(rawLng.toFixed(2))], 12, {
          duration: 0.6,
        });
        setIsLocating(false);
      },
      () => {
        setGeoError(m.locationBlocked);
        setIsLocating(false);
      },
      {
        enableHighAccuracy: false,
        timeout: 8000,
        maximumAge: 60_000,
      },
    );
  }

  return (
    <div className="mt-6 rounded-2xl border border-white/10 bg-slate-900/70 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="size-4 shrink-0 text-lime-400" aria-hidden="true" />
          <span>{m.tapMapHint}</span>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isLocating}
          onClick={handleLocateMe}
        >
          <LocateFixed className="size-4 text-lime-400" aria-hidden="true" />
          <span>{isLocating ? m.locating : m.useMyLocation}</span>
        </Button>
      </div>

      {geoError && (
        <p role="alert" className="mt-2 text-xs text-amber-300">
          {geoError}
        </p>
      )}

      <div className="relative mt-3 h-60 overflow-hidden rounded-2xl border border-white/10 bg-[#0b1120]">
        <div ref={containerRef} className="size-full z-0" />
      </div>

      {latitude !== null && longitude !== null && (
        <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-lime-300">
          <MapPin className="size-3.5" aria-hidden="true" />
          <span>
            {m.yourZone}: {latitude.toFixed(2)}, {longitude.toFixed(2)}
          </span>
        </p>
      )}
    </div>
  );
}
