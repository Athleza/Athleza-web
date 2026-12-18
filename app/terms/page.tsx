import { LegalPage } from "@/components/legal/legal-page";
import { APP_NAME } from "@/lib/site-config";

export default function TermsPage() {
  return (
    <LegalPage pageKey="terms" title="Terms of Service" description={`Rules for using ${APP_NAME}.`}>
      <section>
        <h2>Purpose, beta status, and eligibility</h2>
        <p>
          {APP_NAME} is provided on a free, strictly non-commercial basis to
          help adults discover athletes, sports groups, and training partners.
          Users must provide accurate account information, including a truthful
          date of birth, and must be at least 18 years old.
        </p>
      </section>

      <section>
        <h2>Acceptable use</h2>
        <p>
          Use {APP_NAME} lawfully and respectfully. Harassment, threats, hate,
          fraud, impersonation, spam, unauthorized scraping, exploitation,
          dangerous activity, and attempts to bypass security controls are
          strictly prohibited.
        </p>
      </section>

      <section>
        <h2>User content</h2>
        <p>
          You retain responsibility for content you submit and grant the service
          the limited permission needed to store, display, and moderate it. Do
          not upload content you lack rights to share or personal data belonging
          to others without consent.
        </p>
      </section>

      <section>
        <h2>Moderation and accounts</h2>
        <p>
          Reports may be reviewed and content hidden or removed. Accounts may be
          suspended or deleted for safety, legal, or policy reasons. You may
          permanently delete your account at any time in Account Settings.
        </p>
      </section>

      <section>
        <h2>Service availability and liability</h2>
        <p>
          The service is provided as-is without a promise of uninterrupted
          availability. To the extent permitted by applicable law, the service
          owner is not responsible for user conduct or indirect losses.
          Mandatory French and European consumer rights are not excluded.
        </p>
      </section>
    </LegalPage>
  );
}
