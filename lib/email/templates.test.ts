import { describe, expect, it } from "vitest";

import {
  escapeHtml,
  renderAlertEmail,
  renderPasswordRecoveryEmail,
  resolveEmailLanguage,
  type AlertEmailKind,
} from "./templates";

const ALL_KINDS: AlertEmailKind[] = [
  "connection_request",
  "connection_accepted",
  "new_matching_group",
  "session_created",
  "session_rsvp",
  "group_approved",
  "message",
];

describe("email alert templates", () => {
  it("resolves recipient language from profile language list", () => {
    expect(resolveEmailLanguage(["French", "English"])).toBe("fr");
    expect(resolveEmailLanguage(["Français"])).toBe("fr");
    expect(resolveEmailLanguage(["Persian"])).toBe("fa");
    expect(resolveEmailLanguage(["فارسی"])).toBe("fa");
    expect(resolveEmailLanguage(["English"])).toBe("en");
    expect(resolveEmailLanguage([])).toBe("en");
    expect(resolveEmailLanguage(null)).toBe("en");
  });

  it("renders all 7 alert kinds cleanly across EN, FR, and FA (RTL)", () => {
    for (const kind of ALL_KINDS) {
      const en = renderAlertEmail({
        kind,
        recipientName: "Alex",
        recipientLanguages: ["English"],
        title: "Toulouse Padel Club",
        body: "Padel · Toulouse",
        href: "/groups/123",
        metadata: {
          actorName: "Camille",
          groupName: "Toulouse Padel Club",
          sport: "Padel",
          city: "Toulouse",
          sessionTitle: "Thursday Doubles",
        },
        baseUrl: "https://athleza.com",
      });

      expect(en.subject.length).toBeGreaterThan(8);
      expect(en.html).toContain('lang="en" dir="ltr"');
      expect(en.html).toContain("https://athleza.com/groups/123");
      expect(en.html).toContain("https://athleza.com/settings/account");
      expect(en.text).toContain("https://athleza.com/groups/123");

      const fr = renderAlertEmail({
        kind,
        recipientName: "Lucas",
        recipientLanguages: ["fr"],
        title: "Toulouse Padel Club",
        body: "Padel · Toulouse",
        href: "/groups/123",
        metadata: {
          actorName: "Camille",
          groupName: "Toulouse Padel Club",
          sport: "Padel",
          city: "Toulouse",
          sessionTitle: "Double du jeudi",
        },
        baseUrl: "https://athleza.com/",
      });

      expect(fr.html).toContain('lang="fr" dir="ltr"');
      expect(fr.html).toContain("Gérer mes alertes e-mail");

      const fa = renderAlertEmail({
        kind,
        recipientName: "محمد",
        recipientLanguages: ["Persian"],
        title: "Toulouse Padel Club",
        body: "Padel · Toulouse",
        href: "/groups/123",
        metadata: {
          actorName: "سارا",
          groupName: "Toulouse Padel Club",
          sport: "Padel",
          city: "Toulouse",
          sessionTitle: "تمرین پنجشنبه",
        },
        baseUrl: "https://athleza.com",
      });

      expect(fa.html).toContain('lang="fa" dir="rtl"');
      expect(fa.html).toContain("مدیریت تنظیمات ایمیل");
    }
  });

  it("escapes unsafe HTML characters in dynamic fields", () => {
    const escaped = escapeHtml(`<script>alert("xss")</script> & 'ok'`);
    expect(escaped).toBe("&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;ok&#39;");

    const rendered = renderAlertEmail({
      kind: "message",
      recipientName: "<b>Bob</b>",
      recipientLanguages: ["en"],
      title: "<img src=x onerror=alert(1)>",
      body: "See <script>evil()</script>",
      href: "/rooms/abc",
      metadata: { actorName: "<script>bad</script>" },
      baseUrl: "https://athleza.com",
    });

    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).not.toContain("<img ");
    expect(rendered.html).toContain("&lt;script&gt;bad&lt;/script&gt;");
  });

  it("falls back to /dashboard for external or missing hrefs", () => {
    const rendered = renderAlertEmail({
      kind: "connection_request",
      recipientName: "Sam",
      recipientLanguages: ["en"],
      title: "Leo",
      body: null,
      href: "https://evil.example/phish",
      metadata: { actorName: "Leo" },
      baseUrl: "https://athleza.com",
    });

    expect(rendered.html).toContain("https://athleza.com/dashboard");
    expect(rendered.html).not.toContain("evil.example");
  });

  it("renders localized password recovery emails with safe escaped reset links", () => {
    const resetUrl = "https://athleza.com/auth/callback?token_hash=abc123&type=recovery&next=%2Freset-password";
    const fr = renderPasswordRecoveryEmail({
      recipientName: "Camille",
      recipientLanguages: ["fr"],
      resetUrl,
    });
    expect(fr.html).toContain('lang="fr" dir="ltr"');
    expect(fr.html).toContain("Réinitialisez votre mot de passe");
    expect(fr.html).toContain("token_hash=abc123&amp;type=recovery");

    const fa = renderPasswordRecoveryEmail({
      recipientName: "<b>محمد</b>",
      recipientLanguages: ["fa"],
      resetUrl,
    });
    expect(fa.html).toContain('lang="fa" dir="rtl"');
    expect(fa.html).not.toContain("<b>محمد</b>");
    expect(fa.text).toContain(resetUrl);
  });
});
