import { LegalPage } from "@/components/legal/legal-page";
import { APP_NAME } from "@/lib/site-config";

export default function ContactPage() {
  if (!process.env.SUPPORT_CONTACT) throw new Error("SUPPORT_CONTACT is not defined");
  if (!process.env.PRIVACY_CONTACT) throw new Error("PRIVACY_CONTACT is not defined");
  if (!process.env.LEGAL_OWNER_NAME) throw new Error("LEGAL_OWNER_NAME is not defined");

  return (
    <LegalPage pageKey="contact" title="Contact" description={`How to reach the ${APP_NAME} service contact.`}>
      <section>
        <h2>Support</h2>
        <p>
          Support contact: {process.env.SUPPORT_CONTACT}. Include your account
          email, a short description, and relevant non-sensitive identifiers.
          Never send passwords, access tokens, or private keys.
        </p>
      </section>

      <section>
        <h2>Safety and privacy</h2>
        <p>
          Use in-product reporting for content or member safety concerns.
          Privacy and GDPR requests: {process.env.PRIVACY_CONTACT}. Publisher
          designation: {process.env.LEGAL_OWNER_NAME}.
        </p>
      </section>

      <section>
        <h2>Response process</h2>
        <p>
          Requests are reviewed for acknowledgement, identity verification where
          necessary, and resolution. Immediate physical danger should always be
          reported to local emergency services (112 in the EU / 15, 17, 18 in
          France).
        </p>
      </section>
    </LegalPage>
  );
}
