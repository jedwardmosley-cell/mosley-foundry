import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { WelcomeVideo } from "@/components/WelcomeVideo";
import { WELCOME_COPY } from "@/content/welcome";

export const metadata = { title: "Welcome video" };

/** The welcome video and the complete guide, any time after the first sign-in. Linked from More and the Guide. */
export default async function WelcomePage() {
  await requireUser();
  return (
    <>
      <PageHeader eyebrow="Start here" title={WELCOME_COPY.pageTitle}>{WELCOME_COPY.pageIntro}</PageHeader>
      <div className="max-w-2xl"><WelcomeVideo /></div>
    </>
  );
}
