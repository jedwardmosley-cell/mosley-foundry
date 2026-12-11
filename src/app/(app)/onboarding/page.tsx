import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { PATHWAYS } from "@/content/program";
import { choosePathway } from "@/app/actions/participant";
import { PageHeader } from "@/components/ui";
import { Submit } from "@/components/Submit";
import { BookCard } from "@/components/BookChoice";
import { EDITIONS, RENEWAL_OPEN } from "@/lib/edition";
import { WelcomeVideo } from "@/components/WelcomeVideo";
import { WELCOME_COPY } from "@/content/welcome";

export const metadata = { title: "Choose your program" };

/**
 * The first screen after sign-in. While The Road to Renewal is hidden (RENEWAL_OPEN), it's one step: the welcome
 * video, then the program (Personal, Leading Others, Entrepreneurial). With Renewal open, the book comes first.
 * Someone already set up who comes back to change their program sees only the programs.
 */
export default async function Onboarding({ searchParams }: { searchParams: Promise<{ book?: string }> }) {
  const u = await requireUser("PARTICIPANT");
  const sp = await searchParams;
  const first = u.name.split(" ")[0];
  const settingUp = !(await db.profile.findUnique({ where: { userId: u.id }, select: { onboardedAt: true } }))?.onboardedAt;
  const bookChosen = !RENEWAL_OPEN || !!sp.book || !settingUp;

  if (!bookChosen) {
    return (
      <>
        <PageHeader eyebrow="Getting started" title={`Welcome, ${first}. Which book are you working from?`}>
          The app is built on one of two books. Pick yours, then choose your program.
        </PageHeader>
        <div className="grid gap-5 sm:grid-cols-2">
          <BookCard book="BOTH_HANDS" back="onboarding" />
          <BookCard book="RENEWAL" back="onboarding" />
        </div>
        <p className="mt-8 text-sm muted max-w-2xl">
          This is a leadership development experience, not therapy. You choose how much to disclose. Your reflections and journal are private unless you decide to share specific items with your coach.
        </p>
      </>
    );
  }

  const book = u.edition === "RENEWAL" ? EDITIONS.RENEWAL : EDITIONS.BOTH_HANDS;
  return (
    <>
      {settingUp && (
        <section className="mb-10" aria-label="Welcome">
          <PageHeader eyebrow="Getting started" title={WELCOME_COPY.title(first)}>{WELCOME_COPY.intro}</PageHeader>
          <div className="max-w-2xl"><WelcomeVideo /></div>
        </section>
      )}
      {settingUp ? (
        <div className="mb-5">
          <h2 className="h2">Which program are you in?</h2>
          <p className="mt-1 muted text-[15px] max-w-2xl">This sets which program materials you see. Next, you&apos;ll name the seat you&apos;re in. You can change the program later.</p>
        </div>
      ) : (
        <PageHeader eyebrow={book.name} title={`Which program are you in, ${first}?`}>
          This sets which program materials you see. You can change it any time.
        </PageHeader>
      )}
      {sp.book === "renewal" && <p role="status" className="notice mb-5">You&apos;re in The Road to Renewal. Welcome. Now choose your program.</p>}
      <div className="grid gap-4">
        {Object.values(PATHWAYS).map((p) => (
          <form key={p.key} action={choosePathway} className="card flex flex-col sm:flex-row sm:items-center gap-4 justify-between">
            <input type="hidden" name="pathway" value={p.key} />
            <div>
              <h2 className="h2">{p.name}</h2>
              <p className="muted mt-1 text-[15px]">{p.line}</p>
            </div>
            <Submit className="btn-primary shrink-0">Choose</Submit>
          </form>
        ))}
      </div>
      {settingUp && RENEWAL_OPEN && <p className="mt-6 text-sm"><Link href="/onboarding" className="btn-link">Back to choosing the book</Link></p>}
      <p className="mt-8 text-sm muted max-w-2xl">
        This is a leadership development experience, not therapy. You choose how much to disclose. Your reflections and journal are private unless you decide to share specific items with your coach.
      </p>
    </>
  );
}
