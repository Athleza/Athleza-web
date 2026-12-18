"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, BellRing, CheckCheck } from "lucide-react";

import { useI18n } from "@/components/providers/i18n-provider";
import { Button } from "@/components/ui/button";
import type { BrowserAlertPermission } from "@/hooks/use-notifications";
import type { AppNotification } from "@/lib/sessions/types";
import { cn } from "@/lib/utils";

type NotificationsButtonProps = {
  notifications: AppNotification[];
  unreadCount: number;
  browserPermission: BrowserAlertPermission;
  browserAlertsEnabled: boolean;
  onEnableBrowserAlerts: () => Promise<void>;
  onMarkRead: (notificationId?: string) => Promise<void>;
  onNavigate?: () => void;
};

export function NotificationsButton({
  notifications,
  unreadCount,
  browserPermission,
  browserAlertsEnabled,
  onEnableBrowserAlerts,
  onMarkRead,
  onNavigate,
}: NotificationsButtonProps) {
  const router = useRouter();
  const { locale, engagement, format } = useI18n();
  const nt = engagement.notifications;
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: MouseEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  function formatNotificationText(item: AppNotification) {
    const key = `kind_${item.kind}` as keyof typeof nt;
    const template = nt[key] ?? "{title}";
    return format(template, {
      title: item.title,
      body: item.body ?? "",
    });
  }

  function handleSelect(item: AppNotification) {
    setOpen(false);
    if (!item.read_at) {
      void onMarkRead(item.id);
    }
    if (item.href) {
      onNavigate?.();
      router.push(item.href);
    }
  }

  const label =
    unreadCount > 0
      ? format(nt.bellUnreadAria, { count: unreadCount })
      : nt.bellAria;

  return (
    <div ref={containerRef} className="relative">
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={label}
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="relative"
      >
        <Bell className="size-4" aria-hidden="true" />
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute -top-1 -end-1 inline-flex min-w-4 items-center justify-center rounded-full border border-background bg-primary px-1 text-[10px] leading-3.5 font-bold text-primary-foreground"
          >
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </Button>

      {open && (
        <div
          role="dialog"
          aria-label={nt.title}
          className="absolute end-0 top-full z-50 mt-2 w-80 max-w-[90vw] overflow-hidden rounded-2xl border border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur-xl"
        >
          <div className="flex items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
            <h2 className="text-sm font-semibold text-white">{nt.title}</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void onMarkRead()}
                className="inline-flex items-center gap-1 text-xs font-medium text-lime-300 hover:text-lime-200"
              >
                <CheckCheck className="size-3.5" aria-hidden="true" />
                <span>{nt.markAllRead}</span>
              </button>
            )}
          </div>

          <div className="max-h-72 divide-y divide-white/8 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="px-4 py-8 text-center text-xs text-muted-foreground">
                {nt.empty}
              </p>
            ) : (
              notifications.map((item) => {
                const unread = !item.read_at;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item)}
                    className={cn(
                      "flex w-full flex-col gap-1 px-4 py-3 text-start transition hover:bg-white/5",
                      unread && "bg-lime-400/5",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span
                        className={cn(
                          "text-xs leading-5",
                          unread ? "font-semibold text-white" : "text-slate-300",
                        )}
                      >
                        {formatNotificationText(item)}
                      </span>
                      {unread && (
                        <span
                          aria-hidden="true"
                          className="mt-1.5 size-2 shrink-0 rounded-full bg-lime-400"
                        />
                      )}
                    </div>
                    {item.body && item.kind === "message" && (
                      <span className="line-clamp-1 text-[11px] text-slate-400">
                        {item.body}
                      </span>
                    )}
                    <time
                      dateTime={item.created_at}
                      className="text-[10px] text-slate-500"
                    >
                      {new Intl.DateTimeFormat(locale, {
                        month: "short",
                        day: "numeric",
                        hour: "numeric",
                        minute: "2-digit",
                      }).format(new Date(item.created_at))}
                    </time>
                  </button>
                );
              })
            )}
          </div>

          {browserPermission !== "unsupported" && (
            <div className="border-t border-white/10 bg-white/3 px-4 py-2.5">
              {browserAlertsEnabled ? (
                <p className="inline-flex items-center gap-1.5 text-[11px] text-lime-300">
                  <BellRing className="size-3.5" aria-hidden="true" />
                  <span>{nt.enabledBrowser}</span>
                </p>
              ) : browserPermission === "denied" ? (
                <p className="text-[11px] text-slate-400">{nt.blockedBrowser}</p>
              ) : (
                <button
                  type="button"
                  onClick={() => void onEnableBrowserAlerts()}
                  className="inline-flex items-center gap-1.5 text-[11px] font-medium text-lime-300 hover:text-lime-200"
                >
                  <BellRing className="size-3.5" aria-hidden="true" />
                  <span>{nt.enableBrowser}</span>
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
