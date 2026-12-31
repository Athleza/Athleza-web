import { describe, expect, it } from "vitest";

import { SUPPORTED_LOCALES } from "@/lib/i18n/config";
import {
  getPwaInstallCopy,
  isDismissedRecently,
  isIosDevice,
  PWA_DISMISS_TTL_MS,
  shouldHideBannerOnPath,
} from "./install-copy";

describe("PWA install helpers & localization", () => {
  it("provides complete localized install copy for all 8 supported locales", () => {
    for (const locale of SUPPORTED_LOCALES) {
      const copy = getPwaInstallCopy(locale);
      expect(copy.title.length).toBeGreaterThan(4);
      expect(copy.subtitle.length).toBeGreaterThan(10);
      expect(copy.installCta.length).toBeGreaterThan(1);
      expect(copy.iosStep1.length).toBeGreaterThan(5);
      expect(copy.iosStep2.length).toBeGreaterThan(5);
    }
  });

  it("respects the 14-day dismissal cooldown", () => {
    const now = 1_750_000_000_000;
    expect(isDismissedRecently(null, now)).toBe(false);
    expect(isDismissedRecently("invalid", now)).toBe(false);
    expect(isDismissedRecently(String(now - 1000), now)).toBe(true);
    expect(isDismissedRecently(String(now - PWA_DISMISS_TTL_MS - 1), now)).toBe(false);
  });

  it("detects iPhone and iPadOS devices accurately", () => {
    expect(
      isIosDevice(
        "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
        5,
      ),
    ).toBe(true);
    expect(
      isIosDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15", 5),
    ).toBe(true);
    expect(
      isIosDevice("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15", 0),
    ).toBe(false);
    expect(
      isIosDevice("Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/128.0.0.0 Mobile", 5),
    ).toBe(false);
  });

  it("hides the banner on active chat rooms, auth screens, and admin routes", () => {
    expect(shouldHideBannerOnPath("/rooms/123")).toBe(true);
    expect(shouldHideBannerOnPath("/login")).toBe(true);
    expect(shouldHideBannerOnPath("/register")).toBe(true);
    expect(shouldHideBannerOnPath("/admin")).toBe(true);
    expect(shouldHideBannerOnPath("/")).toBe(false);
    expect(shouldHideBannerOnPath("/toulouse")).toBe(false);
    expect(shouldHideBannerOnPath("/dashboard")).toBe(false);
    expect(shouldHideBannerOnPath("/groups")).toBe(false);
  });
});
