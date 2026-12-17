import { LegalPage } from "@/components/legal/legal-page";
export default function ContactPage() {
  if (!process.env.SUPPORT_CONTACT) throw new Error("SUPPORT_CONTACT is not defined");
  if (!process.env.PRIVACY_CONTACT) throw new Error("PRIVACY_CONTACT is not defined");
  if (!process.env.LEGAL_OWNER_NAME) throw new Error("LEGAL_OWNER_NAME is not defined");
  return <LegalPage title="Contact" description="How to reach the Athlink service owner."><section><h2>Support</h2><p>Support contact: {process.env.SUPPORT_CONTACT}. Include the account email, a short description, and relevant non-sensitive identifiers. Never send passwords, access tokens, or private keys.</p></section><section><h2>Safety and privacy</h2><p>Use in-product reporting for content or member safety concerns. Privacy requests: {process.env.PRIVACY_CONTACT}. Service owner: {process.env.LEGAL_OWNER_NAME}.</p></section><section><h2>Response process</h2><p>Requests should receive an acknowledgement, identity verification where necessary, triage by urgency, and a tracked outcome. Emergency situations should be directed to local emergency services.</p></section></LegalPage>; 
}
