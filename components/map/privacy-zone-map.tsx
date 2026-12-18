"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MapPin, Minus, Plus, RotateCcw, ShieldCheck } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import { translateSportName } from "@/lib/i18n";
import { cn } from "@/lib/utils";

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

const SVG_WIDTH = 900;
const SVG_HEIGHT = 480;

export function PrivacyZoneMap({
  markers,
}: {
  markers: PrivacyMapMarker[];
}) {
  const { locale, engagement, format } = useI18n();
  const m = engagement.map;
  const [zoom, setZoom] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(
    markers[0]?.id ?? null,
  );

  const bounds = useMemo(() => {
    if (markers.length === 0) {
      return { minLat: 20, maxLat: 58, minLng: -15, maxLng: 60 };
    }
    const lats = markers.map((item) => item.lat);
    const lngs = markers.map((item) => item.lng);
    const rawMinLat = Math.min(...lats);
    const rawMaxLat = Math.max(...lats);
    const rawMinLng = Math.min(...lngs);
    const rawMaxLng = Math.max(...lngs);

    const padLat = Math.max(4, (rawMaxLat - rawMinLat) * 0.3) / zoom;
    const padLng = Math.max(8, (rawMaxLng - rawMinLng) * 0.3) / zoom;
    const centerLat = (rawMinLat + rawMaxLat) / 2;
    const centerLng = (rawMinLng + rawMaxLng) / 2;
    const halfLat = ((rawMaxLat - rawMinLat) / 2) / zoom + padLat;
    const halfLng = ((rawMaxLng - rawMinLng) / 2) / zoom + padLng;

    return {
      minLat: Math.max(-75, centerLat - halfLat),
      maxLat: Math.min(78, centerLat + halfLat),
      minLng: Math.max(-180, centerLng - halfLng),
      maxLng: Math.min(180, centerLng + halfLng),
    };
  }, [markers, zoom]);

  const projected = useMemo(() => {
    const spanLng = Math.max(2, bounds.maxLng - bounds.minLng);
    const spanLat = Math.max(2, bounds.maxLat - bounds.minLat);

    return markers.map((marker) => {
      const x = ((marker.lng - bounds.minLng) / spanLng) * (SVG_WIDTH - 120) + 60;
      const y = ((bounds.maxLat - marker.lat) / spanLat) * (SVG_HEIGHT - 100) + 50;
      return { ...marker, x, y };
    });
  }, [bounds, markers]);

  const selected =
    projected.find((item) => item.id === selectedId) ?? projected[0] ?? null;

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
        <div className="relative overflow-hidden rounded-3xl border border-white/10 bg-slate-950/90 shadow-surface">
          <div className="absolute top-3 end-3 z-10 flex gap-1.5 rounded-xl border border-white/10 bg-slate-950/85 p-1 backdrop-blur">
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={m.zoomIn}
              onClick={() => setZoom((z) => Math.min(4, Number((z * 1.35).toFixed(2))))}
            >
              <Plus className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={m.zoomOut}
              onClick={() => setZoom((z) => Math.max(0.6, Number((z / 1.35).toFixed(2))))}
            >
              <Minus className="size-3.5" />
            </Button>
            <Button
              type="button"
              size="icon-xs"
              variant="ghost"
              aria-label={m.resetView}
              onClick={() => setZoom(1)}
            >
              <RotateCcw className="size-3.5" />
            </Button>
          </div>

          <svg
            viewBox={`0 0 ${SVG_WIDTH} ${SVG_HEIGHT}`}
            className="h-[340px] w-full sm:h-[420px]"
            role="img"
            aria-label={m.approxZone}
          >
            <defs>
              <radialGradient id="zoneGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="rgb(163 230 53)" stopOpacity="0.4" />
                <stop offset="70%" stopColor="rgb(163 230 53)" stopOpacity="0.12" />
                <stop offset="100%" stopColor="rgb(163 230 53)" stopOpacity="0" />
              </radialGradient>
            </defs>

            <rect width={SVG_WIDTH} height={SVG_HEIGHT} fill="rgb(2 6 23)" />

            {/* Subtle lat/lng coordinate grid */}
            {Array.from({ length: 8 }, (_, idx) => (
              <line
                key={`v-${idx}`}
                x1={(idx + 1) * (SVG_WIDTH / 9)}
                y1={0}
                x2={(idx + 1) * (SVG_WIDTH / 9)}
                y2={SVG_HEIGHT}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="4 6"
              />
            ))}
            {Array.from({ length: 4 }, (_, idx) => (
              <line
                key={`h-${idx}`}
                x1={0}
                y1={(idx + 1) * (SVG_HEIGHT / 5)}
                x2={SVG_WIDTH}
                y2={(idx + 1) * (SVG_HEIGHT / 5)}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="4 6"
              />
            ))}

            {projected.map((marker) => {
              const isSelected = selected?.id === marker.id;
              return (
                <g
                  key={marker.id}
                  transform={`translate(${marker.x}, ${marker.y})`}
                  onClick={() => setSelectedId(marker.id)}
                  className="cursor-pointer"
                >
                  <circle r={isSelected ? 34 : 26} fill="url(#zoneGlow)" />
                  <circle
                    r={isSelected ? 22 : 16}
                    fill="none"
                    stroke="rgb(163 230 53)"
                    strokeOpacity={isSelected ? 0.85 : 0.35}
                    strokeWidth={isSelected ? 2 : 1.25}
                    strokeDasharray="3 3"
                  />
                  <circle
                    r={isSelected ? 7.5 : 5.5}
                    fill={isSelected ? "rgb(190 242 100)" : "rgb(56 189 248)"}
                    stroke="rgb(2 6 23)"
                    strokeWidth={2}
                  />
                  {isSelected && (
                    <text
                      y={-28}
                      textAnchor="middle"
                      fill="white"
                      fontSize="12"
                      fontWeight="600"
                    >
                      {marker.title}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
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

              <div className="mt-5 max-h-40 space-y-1.5 overflow-y-auto border-t border-white/10 pt-4">
                {projected.slice(0, 8).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setSelectedId(item.id)}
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
