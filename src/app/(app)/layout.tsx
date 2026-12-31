import { redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { requireUser, getCurrentUser } from "@/lib/auth";
import type { Metadata } from "next";
import { editionOf } from "@/lib/edition";
import { Shell } from "@/components/Shell";
import { JourneyBar } from "@/components/JourneyBar";
import { getJourney, JOURNEY_STEPS } from "@/lib/journey";
import { TimezoneSync } from "@/components/Timezone";
import { zoneOf } from "@/lib/userZone";
import { accessOf } from "@/lib/membershipServer";
import { daysLeft } from "@/lib/membership";
import { fmtIn } from "@/lib/zone";
import { MEMBERSHIP_WORDS, ENDING_SOON_DAYS } from "@/content/membership";

/** The browser tab carries the edition's name. */
export async function generateMetadata(): Promise<Metadata> {
  const name = editionOf((await getCurrentUser())?.edition).name;
  return { title: { default: name, template: `%s | ${name}` } };
}

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  // Accounts created with a temporary password must set their own before using the app.
  if (user.mustChangePassword) redirect("/account/password");
  const journey = user.role === "PARTICIPANT" ? await getJourney(user.id) : null;
  // Administrators see new sign-ups at the top of every page until they act on them.
  // Everyone's browser time zone is kept, so session times and reminders are in their own time.
  const zone = await zoneOf(user);
  // Near the end of the free 30 days, and after them, one quiet line at the top says so. Never a countdown before that.
  const access = user.role === "PARTICIPANT" ? await accessOf(user) : null;
  const ends = access?.state === "TRIAL" && access.trialEndsAt && daysLeft(access.trialEndsAt, new Date()) <= ENDING_SOON_DAYS
    ? fmtIn(new Date(access.trialEndsAt.getTime() - 1), zone, { month: "long", day: "numeric" }) : null;
  const banner = access?.state === "LOCKED" || ends ? (
    <Link href="/membership" className="mb-6 flex items-center justify-between gap-3 border-l-4 border-gold bg-gold-soft px-4 py-3 text-[15px] text-ink transition hover:text-link">
      <span>{ends ? MEMBERSHIP_WORDS.bannerSoon(ends) : MEMBERSHIP_WORDS.lockedShort}</span>
      <span className="shrink-0 text-sm btn-link">{MEMBERSHIP_WORDS.banner}</span>
    </Link>
  ) : null;
  const waiting = user.role === "ADMIN" ? await db.user.count({ where: { status: "PENDING", isDemo: user.isDemo, OR: [{ orgId: null }, { orgId: user.orgId ?? "__none__" }] } }) : 0;
  return (
    <Shell user={user} journey={waiting > 0 ? (
      <Link href="/admin/people" className="mb-6 flex items-center justify-between gap-3 border-l-4 border-gold bg-gold-soft px-4 py-3 text-[15px] text-ink transition hover:text-link">
        <span><span className="font-bold text-heading">{waiting} new {waiting === 1 ? "sign-up is" : "sign-ups are"} waiting.</span> Approve, decline or delete.</span>
        <span className="shrink-0 text-sm btn-link">Review</span>
      </Link>
    ) : journey && <>{banner}<JourneyBar steps={JOURNEY_STEPS.map((s) => ({ ...s }))} done={journey.done} current={journey.current} cycle={journey.cycle} identityMissing={journey.identityMissing} roadMissing={journey.roadMissing} lookedBack={journey.lookedBack} /></>}>
      {children}
      <TimezoneSync saved={zone} />
    </Shell>
  );
}
