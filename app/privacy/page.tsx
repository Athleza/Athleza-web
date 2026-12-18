import { LegalPage } from "@/components/legal/legal-page";
import { APP_NAME, HOSTING_PROVIDER_NAME } from "@/lib/site-config";

export default function PrivacyPage() {
  if (!process.env.LEGAL_OWNER_NAME) throw new Error("LEGAL_OWNER_NAME is not defined");
  if (!process.env.PRIVACY_CONTACT) throw new Error("PRIVACY_CONTACT is not defined");

  return (
    <LegalPage
      pageKey="privacy"
      title="Privacy Notice"
      description={`How ${APP_NAME} collects, protects, and deletes personal data under EU/French GDPR (RGPD).`}
    >
      <section>
        <h2>Data controller and contact</h2>
        <p>
          Data controller designation: {process.env.LEGAL_OWNER_NAME}. Privacy
          and data-rights requests: {process.env.PRIVACY_CONTACT}. See the Legal
          Notice for hosting disclosures.
        </p>
      </section>

      <section>
        <h2>Data collected</h2>
        <p>
          Depending on what you choose to share: account email, password hash,
          date of birth (used to enforce 18+ eligibility and compute approximate
          age), display name, bio, approximate city/country, languages, sports,
          schedule availability, optional connection/dating intent, connections,
          groups, posts, messages, reports, security logs, and uploaded images.
        </p>
      </section>

      <section>
        <h2>Purposes and legal basis</h2>
        <p>
          Data is processed solely to provide authentication, athlete matching,
          group communities, connection-only messaging, safety moderation, abuse
          prevention, and service security (performance of the service under
          GDPR art. 6(1)(b), explicit user choices for optional profile fields,
          and legitimate interest/legal compliance for safety and security logs
          under art. 6(1)(f) and 6(1)(c)). Data is never sold or used for
          advertising.
        </p>
      </section>

      <section>
        <h2>Subprocessors and storage</h2>
        <p>
          Data is processed via {HOSTING_PROVIDER_NAME} (application hosting) and
          Supabase Inc. (authentication, PostgreSQL database, and media
          storage). Active account data is kept until you delete your account.
          Anonymized moderation and security audit records may be retained
          temporarily where needed for safety, abuse prevention, or legal defense.
        </p>
      </section>

      <section>
        <h2>Your GDPR (RGPD) rights</h2>
        <p>
          You can delete your account directly in Account Settings. Under GDPR,
          you also have the right to request access, rectification, erasure,
          restriction, portability, or objection by writing to{" "}
          {process.env.PRIVACY_CONTACT}. If you believe your rights are not
          respected, you may file a complaint with the French supervisory
          authority, CNIL (https://www.cnil.fr).
        </p>
      </section>

      <section>
        <h2>Cookies and browser storage</h2>
        <p>
          Only strictly necessary cookies and local browser storage are used to
          maintain authentication, security, and core session state. No
          advertising, analytics, or third-party tracking cookies are active.
        </p>
      </section>
    </LegalPage>
  );
}
