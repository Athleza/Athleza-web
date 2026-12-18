import { LegalPage } from "@/components/legal/legal-page";
import {
  APP_NAME,
  HOSTING_PROVIDER_ADDRESS,
  HOSTING_PROVIDER_CONTACT,
  HOSTING_PROVIDER_NAME,
} from "@/lib/site-config";

export default function MentionsLegalesPage() {
  if (!process.env.SUPPORT_CONTACT) throw new Error("SUPPORT_CONTACT is not defined");
  if (!process.env.LEGAL_OWNER_NAME) throw new Error("LEGAL_OWNER_NAME is not defined");

  return (
    <LegalPage
      pageKey="mentions"
      title="Legal Notice (Mentions légales)"
      description={`Publisher and hosting disclosures for ${APP_NAME} in accordance with French law (LCEN, art. 1-1).`}
    >
      <section>
        <h2>Publisher status</h2>
        <p>
          {APP_NAME} is operated on a strictly non-commercial, free, and
          non-advertising basis by an individual publisher (particulier) for
          sports community testing and coordination.
        </p>
        <p>
          Publisher designation: {process.env.LEGAL_OWNER_NAME}. In accordance
          with article 1-1 of the French Law for Confidence in the Digital
          Economy (LCEN), the publisher&apos;s personal identification details
          have been registered with the domain registrar and hosting providers.
        </p>
      </section>

      <section>
        <h2>Contact</h2>
        <p>
          Email: {process.env.SUPPORT_CONTACT}. For safety incidents, privacy
          requests, or content-removal notices, please include the relevant page
          link or non-sensitive identifier.
        </p>
      </section>

      <section>
        <h2>Web hosting (Hébergeur)</h2>
        <p>
          Application hosting: {HOSTING_PROVIDER_NAME}, {HOSTING_PROVIDER_ADDRESS}
          . Contact: {HOSTING_PROVIDER_CONTACT}.
        </p>
        <p>
          Authentication, database, and media storage infrastructure: Supabase
          Inc. (https://supabase.com/contact).
        </p>
      </section>
    </LegalPage>
  );
}
