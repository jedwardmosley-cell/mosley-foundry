import { LegalPage } from "@/components/LegalPage";
import { PRIVACY, PRIVACY_INTRO, LEGAL_LINKS } from "@/content/legal";

export const metadata = { title: "Privacy policy" };

export default function PrivacyPage() {
  return <LegalPage title={LEGAL_LINKS.privacy} intro={PRIVACY_INTRO} sections={PRIVACY} other={{ href: "/terms", label: LEGAL_LINKS.terms }} />;
}
