import { LocalizedLegalDocument } from "@/components/legal/legal-page";

export default function ContactPage() {
  if (!process.env.SUPPORT_CONTACT) throw new Error("SUPPORT_CONTACT is not defined");
  if (!process.env.PRIVACY_CONTACT) throw new Error("PRIVACY_CONTACT is not defined");
  if (!process.env.LEGAL_OWNER_NAME) throw new Error("LEGAL_OWNER_NAME is not defined");

  return (
    <LocalizedLegalDocument
      pageKey="contact"
      legalOwnerName={process.env.LEGAL_OWNER_NAME}
      supportContact={process.env.SUPPORT_CONTACT}
      privacyContact={process.env.PRIVACY_CONTACT}
    />
  );
}
