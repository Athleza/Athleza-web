"use client";

/**
 * Fire-and-forget trigger so newly created database notifications
 * (connection requests, matching groups, sessions, approvals) are
 * emailed promptly without slowing down UI navigation.
 */
export function triggerEmailAlertDispatch(): void {
  if (typeof window === "undefined") return;
  void fetch("/api/notifications/dispatch", {
    method: "POST",
    keepalive: true,
  }).catch(() => {
    // Non-blocking best-effort dispatch
  });
}
