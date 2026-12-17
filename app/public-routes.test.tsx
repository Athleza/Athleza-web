import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import TermsPage from "./terms/page";
import PrivacyPage from "./privacy/page";
import SafetyPage from "./safety/page";
import MentionsLegalesPage from "./mentions-legales/page";
import ContactPage from "./contact/page";

describe("public launch routes", () => {
  const originalEnv = { ...process.env };

  beforeEach(() => {
    process.env.LEGAL_OWNER_NAME = "Spornest Test Owner";
    process.env.SUPPORT_CONTACT = "support@example.invalid";
    process.env.PRIVACY_CONTACT = "privacy@example.invalid";
  });

  afterEach(() => {
    process.env = { ...originalEnv };
  });

  for (const [name, Page, heading] of [
    ["Terms", TermsPage, /terms of service/i],
    ["Privacy", PrivacyPage, /privacy notice/i],
    ["Safety", SafetyPage, /safety and community guidelines/i],
    ["Legal Notice", MentionsLegalesPage, /legal notice/i],
    ["Contact", ContactPage, /contact/i],
  ] as const) {
    it(`renders ${name}`, () => {
      render(<Page />);
      expect(screen.getByRole("heading", { level: 1, name: heading })).toBeInTheDocument();
      expect(screen.getByRole("navigation", { name: /legal and safety pages/i })).toBeInTheDocument();
    });
  }
});
