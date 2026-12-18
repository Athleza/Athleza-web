import { LocalizedLegalDocument } from "@/components/legal/legal-page";

export default function PrivacyPage() {
  if (!process.env.LEGAL_OWNER_NAME) throw new Error("LEGAL_OWNER_NAME is not defined");
  if (!process.env.PRIVACY_CONTACT) throw new Error("PRIVACY_CONTACT is not defined");

  return (
    <LocalizedLegalDocument
      pageKey="privacy"
      legalOwnerName={process.env.LEGAL_OWNER_NAME}
      privacyContact={process.env.PRIVACY_CONTACT}
    />
  );
}
