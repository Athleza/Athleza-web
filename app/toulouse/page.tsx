import type { Metadata } from "next";

import { ToulouseLandingClient } from "@/components/landing/ToulouseLandingClient";
import { APP_NAME } from "@/lib/site-config";

export const metadata: Metadata = {
  title: `Sport & Partenaires à Toulouse — Padel, Running, Natation, Ski`,
  description:
    "Trouvez gratuitement des partenaires de sport à Toulouse : padel, running bords de Garonne et Canal du Midi, natation, escalade et sorties ski Pyrénées sur Athleza.",
  keywords: [
    "partenaire padel Toulouse",
    "trouver partenaire sport Toulouse",
    "running club Toulouse",
    "4e joueur padel Toulouse",
    "natation Toulouse",
    "sortie ski Pyrénées Toulouse",
    "escalade bloc Toulouse",
    "sports partners Toulouse",
    `${APP_NAME} Toulouse`,
  ],
  alternates: {
    canonical: "/toulouse",
  },
  openGraph: {
    type: "website",
    title: `Sport & Partenaires à Toulouse | ${APP_NAME}`,
    description:
      "Trouvez des partenaires de padel, running, natation, escalade et ski Pyrénées à votre niveau à Toulouse — 100% gratuit sur Athleza.",
    url: "/toulouse",
  },
};

const toulouseJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    {
      "@type": "Question",
      name: "Est-ce que Athleza est vraiment gratuit à Toulouse ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Oui, 100% gratuit (18+). Vous pouvez créer votre profil multisport, découvrir des partenaires à Toulouse, rejoindre des groupes et discuter dans la messagerie sans abonnement.",
      },
    },
    {
      "@type": "Question",
      name: "Comment trouver un 4e joueur de padel ou un partenaire de running à Toulouse ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Indiquez vos sports et votre niveau réel, explorez les groupes ouverts autour de Toulouse ou connectez-vous directement avec des profils compatibles.",
      },
    },
    {
      "@type": "Question",
      name: "Est-ce que mon adresse exacte est affichée sur la carte ?",
      acceptedAnswer: {
        "@type": "Answer",
        text: "Jamais. La visibilité carte est strictement opt-in (désactivée par défaut) et n'utilise qu'un rayon approximatif.",
      },
    },
  ],
};

export default function ToulousePage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(toulouseJsonLd).replace(/</g, "\\u003c"),
        }}
      />
      <ToulouseLandingClient />
    </>
  );
}
