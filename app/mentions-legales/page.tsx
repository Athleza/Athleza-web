import { LocalizedLegalDocument } from "@/components/legal/legal-page";

export default function MentionsLegalesPage() {
  if (!process.env.SUPPORT_CONTACT) throw new Error("SUPPORT_CONTACT is not defined");
  if (!process.env.LEGAL_OWNER_NAME) throw new Error("LEGAL_OWNER_NAME is not defined");

  return (
    <LocalizedLegalDocument
      pageKey="mentions"
      legalOwnerName={process.env.LEGAL_OWNER_NAME}
      supportContact={process.env.SUPPORT_CONTACT}
    />
  );
}
