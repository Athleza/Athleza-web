"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type LType from "leaflet";
import { MapPin, Minus, Plus, RotateCcw, ShieldCheck } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { translateSportName } from "@/lib/i18n";
import { cn } from "@/lib/utils";

import "leaflet/dist/leaflet.css";

export type PrivacyMapMarker = {
  id: string;
  title: string;
  subtitle: string;
  sport?: string;
  badge?: string;
  lat: number;
  lng: number;
  href: string;
  actionLabel: string;
};

const OSM_TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_FR_FALLBACK_URL =
  "https://{s}.tile.openstreetmap.fr/osmfr/{z}/{x}/{y}.png";

function deconflictMarkers(markers: PrivacyMapMarker[]): PrivacyMapMarker[] {
  const counts = new Map<string, number>();
  return markers.map((marker) => {
    const key = `${marker.lat.toFixed(2)},${marker.lng.toFixed(2)}`;
    const index = counts.get(key) ?? 0;
    counts.set(key, index + 1);
    if (index === 0) return marker;
    const angle = index * 2.39996; // Golden angle spread inside ~1 km zone
    const radius = 0.006 * Math.sqrt(index);
    return {
      ...marker,
      lat: Number((marker.lat + Math.sin(angle) * radius).toFixed(4)),
      lng: Number((marker.lng + Math.cos(angle) * radius).toFixed(4)),
    };
  });
}

export function PrivacyZoneMap({
  markers: rawMarkers,
  viewerLocation = null,
}: {
  markers: PrivacyMapMarker[];
  viewerLocation?: { lat: number; lng: number } | null;
}) {
  const markers = useMemo(() => deconflictMarkers(rawMarkers), [rawMarkers]);
  const { locale, engagement, format } = useI18n();
  const m = engagement.map;
  const [selectedId, setSelectedId] = useState<string | null>(
    markers[0]?.id ?? null,
  );
  const [mapReady, setMapReady] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const leafletRef = useRef<typeof LType | null>(null);
  const mapRef = useRef<LType.Map | null>(null);
  const layerGroupRef = useRef<LType.LayerGroup | null>(null);

  const activeSelectedId =
    markers.some((item) => item.id === selectedId)
      ? selectedId
      : (markers[0]?.id ?? null);

  const selected =
    markers.find((item) => item.id === activeSelectedId) ?? markers[0] ?? null;

  const fitAllMarkers = useCallback(
    (animate = true) => {
      const map = mapRef.current;
      const L = leafletRef.current;
      if (!map || !L) return;

      const points: Array<[number, number]> = markers.map((item) => [
        item.lat,
        item.lng,
      ]);
      if (viewerLocation) {
        points.push([viewerLocation.lat, viewerLocation.lng]);
      }

      if (points.length === 0) return;

      if (points.length === 1) {
        map.setView(points[0], 12, { animate });
        return;
      }

      const bounds = L.latLngBounds(points);
      if (bounds.getNorthEast().equals(bounds.getSouthWest())) {
        map.setView(points[0], 12, { animate });
      } else {
        map.fitBounds(bounds, {
          padding: [48, 48],
          maxZoom: 12,
          animate,
        });
      }
    },
    [markers, viewerLocation],
  );

  useEffect(() => {
    const container = containerRef.current;
    if (!container || markers.length === 0) return;

    let cancelled = false;
    let resizeObserver: ResizeObserver | null = null;

    async function initMap() {
      const L = (await import("leaflet")).default;
      if (cancelled || !containerRef.current || mapRef.current) return;

      leafletRef.current = L;

      const initialCenter: [number, number] = markers[0]
        ? [markers[0].lat, markers[0].lng]
        : [48.86, 2.35];

      const map = L.map(containerRef.current, {
        center: initialCenter,
        zoom: 11,
        minZoom: 2,
        maxZoom: 14,
        zoomControl: false,
        attributionControl: true,
      });

      let fallbackApplied = false;
      const primaryLayer = L.tileLayer(OSM_TILE_URL, {
        maxZoom: 14,
        attribution: "&copy; OpenStreetMap contributors",
      });

      primaryLayer.on("tileerror", () => {
        if (fallbackApplied || cancelled) return;
        fallbackApplied = true;
        primaryLayer.remove();
        L.tileLayer(OSM_FR_FALLBACK_URL, {
          subdomains: "abc",
          maxZoom: 14,
          attribution: "&copy; OpenStreetMap contributors",
        }).addTo(map);
      });

      primaryLayer.addTo(map);

      const group = L.layerGroup().addTo(map);
      mapRef.current = map;
      layerGroupRef.current = group;

      window.requestAnimationFrame(() => {
        if (!cancelled) {
          map.invalidateSize();
          setMapReady(true);
        }
      });

      if (typeof ResizeObserver !== "undefined" && containerRef.current) {
        resizeObserver = new ResizeObserver(() => {
          map.invalidateSize();
        });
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
  }, [markers.length > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    const map = mapRef.current;
    const L = leafletRef.current;
    const group = layerGroupRef.current;
    if (!map || !L || !group || !mapReady) return;

    group.clearLayers();

    if (viewerLocation) {
      L.circle([viewerLocation.lat, viewerLocation.lng], {
        radius: 1500,
        color: "#f8fafc",
        weight: 1.5,
        opacity: 0.7,
        fillColor: "#f8fafc",
        fillOpacity: 0.08,
        dashArray: "4 4",
      }).addTo(group);

      L.circleMarker([viewerLocation.lat, viewerLocation.lng], {
        radius: 6,
        color: "#020617",
        weight: 2,
        fillColor: "#f8fafc",
        fillOpacity: 1,
      })
        .bindTooltip(m.yourZone, {
          direction: "top",
          offset: [0, -8],
          className: "spornest-map-tooltip",
        })
        .addTo(group);
    }

    const ordered = [
      ...markers.filter((item) => item.id !== activeSelectedId),
      ...markers.filter((item) => item.id === activeSelectedId),
    ];

    for (const marker of ordered) {
      const isSelected = marker.id === activeSelectedId;

      const zoneCircle = L.circle([marker.lat, marker.lng], {
        radius: 1500,
        color: isSelected ? "#a3e635" : "#38bdf8",
        weight: isSelected ? 2 : 1.25,
        opacity: isSelected ? 0.85 : 0.45,
        fillColor: isSelected ? "#a3e635" : "#38bdf8",
        fillOpacity: isSelected ? 0.18 : 0.08,
        dashArray: "4 4",
      });

      const dot = L.circleMarker([marker.lat, marker.lng], {
        radius: isSelected ? 9 : 6.5,
        color: "#020617",
        weight: 2,
        fillColor: isSelected ? "#bef264" : "#38bdf8",
        fillOpacity: 1,
      });

      dot.bindTooltip(
        `${marker.title}${marker.subtitle ? ` · ${marker.subtitle}` : ""}`,
        {
          direction: "top",
          offset: [0, -8],
          className: "spornest-map-tooltip",
        },
      );

      const handleClick = () => {
        setSelectedId(marker.id);
      };

      zoneCircle.on("click", handleClick);
      dot.on("click", handleClick);

      zoneCircle.addTo(group);
      dot.addTo(group);
    }
  }, [activeSelectedId, m.yourZone, mapReady, markers, viewerLocation]);

  useEffect(() => {
    if (!mapReady) return;
    fitAllMarkers(false);
  }, [fitAllMarkers, mapReady]);

  function focusMarker(marker: PrivacyMapMarker) {
    setSelectedId(marker.id);
    const map = mapRef.current;
    if (map) {
      map.flyTo([marker.lat, marker.lng], Math.max(map.getZoom(), 11), {
        duration: 0.45,
      });
    }
  }

  if (markers.length === 0) {
    return (
      <div className="rounded-3xl border border-dashed border-white/15 bg-slate-950/60 p-10 text-center">
        <MapPin className="mx-auto size-8 text-lime-300/70" aria-hidden="true" />
        <p className="mt-3 text-sm text-slate-300">{m.emptyGeo}</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-lime-400/20 bg-lime-400/5 px-4 py-3 text-xs text-lime-100">
        <span className="inline-flex items-center gap-2">
          <ShieldCheck className="size-4 shrink-0 text-lime-300" aria-hidden="true" />
          <span>{m.privacyNote}</span>
        </span>
        <span className="text-slate-300">
          {format(m.itemsShown, { count: markers.length })}
        </span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <div className="relative h-[360px] overflow-hidden rounded-3xl border border-white/10 bg-[#0b1120] shadow-surface sm:h-[440px]">
          <div ref={containerRef} className="size-full z-0" />

          <div className="absolute top-3 end-3 z-[400] flex flex-col gap-1 rounded-xl border border-white/15 bg-slate-950/90 p-1 shadow-lg backdrop-blur">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={m.zoomIn}
              onClick={() => mapRef.current?.zoomIn()}
            >
              <Plus className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={m.zoomOut}
              onClick={() => mapRef.current?.zoomOut()}
            >
              <Minus className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={m.resetView}
              onClick={() => fitAllMarkers(true)}
            >
              <RotateCcw className="size-3.5" />
            </Button>
          </div>
        </div>

        <aside className="flex flex-col justify-between rounded-3xl border border-white/10 bg-surface/85 p-5 shadow-surface">
          {selected ? (
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-lime-300">
                {m.approxZone}
              </p>
              <h3 className="mt-2 text-xl font-bold text-white">
                {selected.title}
              </h3>
              <p className="mt-1 text-sm text-muted-foreground">
                {selected.subtitle}
              </p>

              <div className="mt-4 flex flex-wrap gap-2">
                {selected.sport && (
                  <span className="rounded-full bg-lime-400/15 px-3 py-1 text-xs font-medium text-lime-300">
                    {translateSportName(locale, selected.sport)}
                  </span>
                )}
                {selected.badge && (
                  <span className="rounded-full border border-white/10 px-3 py-1 text-xs text-slate-300">
                    {selected.badge}
                  </span>
                )}
              </div>

              <div className="mt-5 max-h-44 space-y-1.5 overflow-y-auto border-t border-white/10 pt-4">
                {markers.slice(0, 12).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => focusMarker(item)}
                    className={cn(
                      "flex w-full items-center justify-between rounded-xl px-2.5 py-1.5 text-start text-xs transition",
                      selected.id === item.id
                        ? "bg-lime-400/15 text-lime-200"
                        : "text-slate-300 hover:bg-white/5",
                    )}
                  >
                    <span className="truncate font-medium">{item.title}</span>
                    <span className="ms-2 shrink-0 text-slate-400">
                      {item.subtitle}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">{m.selectMarker}</p>
          )}

          {selected && (
            <Button
              nativeButton={false}
              render={<Link href={selected.href} />}
              className="mt-5 w-full"
            >
              {selected.actionLabel}
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
