"use client";

import { useCallback, useEffect, useState } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";

import type { AppNotification } from "@/lib/sessions/types";

const BROWSER_ALERTS_KEY = "spornest-browser-alerts";

export type BrowserAlertPermission = "unsupported" | NotificationPermission;

export function useNotifications(supabase: SupabaseClient, userId: string | null) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [browserPermission, setBrowserPermission] =
    useState<BrowserAlertPermission>("default");
  const [browserAlertsEnabled, setBrowserAlertsEnabled] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      if (typeof window === "undefined" || !("Notification" in window)) {
        setBrowserPermission("unsupported");
        return;
      }
      setBrowserPermission(window.Notification.permission);
      try {
        setBrowserAlertsEnabled(
          window.localStorage.getItem(BROWSER_ALERTS_KEY) === "1" &&
            window.Notification.permission === "granted",
        );
      } catch {
        setBrowserAlertsEnabled(false);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const refreshNotifications = useCallback(async () => {
    if (!userId) {
      setNotifications([]);
      return;
    }

    const { data, error } = await supabase
      .from("notifications")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(20);

    if (error) {
      return;
    }

    setNotifications((data ?? []) as AppNotification[]);
  }, [supabase, userId]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void refreshNotifications();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [refreshNotifications]);

  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`notifications-${userId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const incoming = payload.new as AppNotification | undefined;
          if (!incoming?.id) return;
          setNotifications((current) => {
            if (current.some((item) => item.id === incoming.id)) return current;
            return [incoming, ...current].slice(0, 20);
          });

          if (
            typeof window !== "undefined" &&
            "Notification" in window &&
            window.Notification.permission === "granted" &&
            browserAlertsEnabled
          ) {
            try {
              new window.Notification(incoming.title, {
                body: incoming.body ?? undefined,
              });
            } catch {
              // Ignore Notification constructor errors in restricted browsers.
            }
          }
        },
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "notifications",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const updated = payload.new as AppNotification | undefined;
          if (!updated?.id) return;
          setNotifications((current) =>
            current.map((item) => (item.id === updated.id ? updated : item)),
          );
        },
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [browserAlertsEnabled, supabase, userId]);

  const markAsRead = useCallback(
    async (notificationId?: string) => {
      if (!userId) return;
      const now = new Date().toISOString();
      setNotifications((current) =>
        current.map((item) =>
          !notificationId || item.id === notificationId
            ? { ...item, read_at: item.read_at ?? now }
            : item,
        ),
      );
      await supabase.rpc("mark_notifications_read", {
        target_notification_id: notificationId ?? null,
      });
    },
    [supabase, userId],
  );

  const enableBrowserAlerts = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserPermission("unsupported");
      return;
    }
    const result = await window.Notification.requestPermission();
    setBrowserPermission(result);
    const enabled = result === "granted";
    setBrowserAlertsEnabled(enabled);
    try {
      window.localStorage.setItem(BROWSER_ALERTS_KEY, enabled ? "1" : "0");
    } catch {
      // Ignore storage restrictions.
    }
  }, []);

  const unreadCount = notifications.filter((item) => !item.read_at).length;

  return {
    notifications,
    unreadCount,
    markAsRead,
    browserPermission,
    browserAlertsEnabled,
    enableBrowserAlerts,
  };
}
