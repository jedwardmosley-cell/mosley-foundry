import { LegalPage } from "@/components/LegalPage";
import { TERMS, TERMS_INTRO, LEGAL_LINKS } from "@/content/legal";

export const metadata = { title: "Terms" };

export default function TermsPage() {
  return <LegalPage title={LEGAL_LINKS.terms} intro={TERMS_INTRO} sections={TERMS} other={{ href: "/privacy", label: LEGAL_LINKS.privacy }} />;
}
