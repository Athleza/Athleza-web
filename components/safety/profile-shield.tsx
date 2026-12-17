"use client";

import { useEffect, useState, type ReactNode } from "react";

import { cn } from "@/lib/utils";

/**
 * Best-effort client-side deterrent against casual saving, copying, printing,
 * and background snapshot previews when viewing another athlete's profile.
 * Browsers cannot prevent OS-level screenshots or network inspection.
 */
export function ProfileShield({
  enabled,
  children,
  className,
}: {
  enabled: boolean;
  children: ReactNode;
  className?: string;
}) {
  const [isHidden, setIsHidden] = useState(false);

  useEffect(() => {
    if (!enabled) return;

    function handleKeyDown(event: KeyboardEvent) {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target instanceof HTMLInputElement
        || target instanceof HTMLTextAreaElement
        || target?.isContentEditable;

      const key = event.key.toLowerCase();
      if ((event.metaKey || event.ctrlKey) && (key === "s" || key === "p")) {
        event.preventDefault();
        return;
      }

      if ((event.metaKey || event.ctrlKey) && key === "c" && !isEditable) {
        event.preventDefault();
        return;
      }

      if (event.key === "PrintScreen") {
        event.preventDefault();
        if (navigator.clipboard?.writeText) {
          void navigator.clipboard.writeText("").catch(() => {});
        }
      }
    }

    function handleVisibilityChange() {
      setIsHidden(document.hidden);
    }

    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, [enabled]);

  if (!enabled) {
    return <div className={className}>{children}</div>;
  }

  return (
    <>
      <div className="hidden print:block rounded-3xl border border-white/10 p-10 text-center">
        <p className="text-lg font-semibold">
          Printing and saving athlete profiles is disabled for member privacy.
        </p>
      </div>
      <div
        onContextMenu={(event) => event.preventDefault()}
        onCopy={(event) => event.preventDefault()}
        onCut={(event) => event.preventDefault()}
        onDragStart={(event) => event.preventDefault()}
        className={cn(
          "select-none [-webkit-touch-callout:none] print:hidden transition duration-150",
          isHidden && "blur-md",
          className,
        )}
      >
        {children}
      </div>
    </>
  );
}
