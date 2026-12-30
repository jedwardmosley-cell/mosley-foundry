import { redirect } from "next/navigation";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { accessOf, paymentsOn } from "@/lib/membershipServer";
import { zoneOf } from "@/lib/userZone";
import { fmtIn } from "@/lib/zone";
import { PageHeader, Card } from "@/components/ui";
import { Submit } from "@/components/Submit";
import { subscribe, cancelMembership, resumeMembership, updateCard } from "@/app/actions/membership";
import { MEMBERSHIP_WORDS as W, PLANS, ENDING_SOON_DAYS, type Plan } from "@/content/membership";
import { daysLeft } from "@/lib/membership";
import { LEGAL_LINKS } from "@/content/legal";

export const metadata = { title: "Membership" };
const LONG: Intl.DateTimeFormatOptions = { month: "long", day: "numeric", year: "numeric" };

export default async function MembershipPage({ searchParams }: { searchParams: Promise<{ locked?: string; pay?: string; done?: string; welcome?: string; card?: string }> }) {
  const u = await requireUser("PARTICIPANT");
  const sp = await searchParams;
  const a = await accessOf(u);
  if (a.state === "OPEN") redirect("/settings");
  const zone = await zoneOf(u);
  const m = await db.membership.findUnique({ where: { userId: u.id } });
  const date = (d: Date) => fmtIn(d, zone, LONG);
  // The trial's last day: it ends at the start of the next one.
  const lastDay = a.trialEndsAt ? date(new Date(a.trialEndsAt.getTime() - 1)) : "";
  const soon = a.trialEndsAt ? daysLeft(a.trialEndsAt, new Date()) <= ENDING_SOON_DAYS : false;

  return (
    <>
      <PageHeader title={W.title}>{W.intro}</PageHeader>

      {sp.welcome && <p role="status" className="notice mb-5">{W.welcome}</p>}
      {sp.done === "cancelled" && <p role="status" className="notice mb-5">{W.cancelled}</p>}
      {sp.done === "resumed" && <p role="status" className="notice mb-5">{W.resumed}</p>}
      {sp.pay === "pending" && <p role="status" className="notice mb-5">{W.paying}</p>}
      {sp.pay === "cancelled" && <p role="status" className="notice mb-5">{W.checkoutCancelled}</p>}
      {sp.pay === "off" && <p role="status" className="notice mb-5">{W.payOff}</p>}
      {sp.card === "off" && <p role="status" className="notice mb-5">{W.cardOff}</p>}
      {sp.locked && a.state === "LOCKED" && <p role="alert" className="notice mb-5 !bg-gold-soft">{W.lockedAction}</p>}

      <Card className="mb-5">
        <p className="section-label">Where you are</p>
        <p className="mt-2 text-[16px] text-heading">
          {a.state === "TRIAL" && (soon ? W.trialSoon(lastDay) : W.trial(lastDay))}
          {a.state === "LOCKED" && W.locked}
          {a.state === "SPONSORED" && W.sponsored}
          {a.state === "MEMBER" && m?.status === "past_due" && W.pastDue}
          {a.state === "MEMBER" && m?.status !== "past_due" && m?.paidThrough && (m.cancelAtPeriodEnd ? W.memberEnding(date(m.paidThrough)) : W.member(PLANS[(m.plan || "MONTHLY") as Plan].label.toLowerCase(), date(m.paidThrough)))}
        </p>
        {a.state === "MEMBER" && m?.stripeSubscriptionId && (
          <div className="mt-4 flex flex-wrap gap-3">
            {m.cancelAtPeriodEnd
              ? <form action={resumeMembership}><Submit>{W.resume}</Submit></form>
              : <form action={cancelMembership}><button className="btn-quiet !text-alert">{W.cancel}</button></form>}
            <form action={updateCard}><button className="btn-quiet">{W.card}</button></form>
          </div>
        )}
      </Card>

      {(a.state === "TRIAL" || a.state === "LOCKED") && (
        <Card>
          <h2 className="h3">{W.choose}</h2>
          <ul className="mt-3 list-disc space-y-1 pl-5 text-[15px]">{W.includes.map((x) => <li key={x}>{x}</li>)}</ul>
          {!paymentsOn() && <p className="mt-4 notice">{W.payOff}</p>}
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {(Object.keys(PLANS) as Plan[]).map((k) => (
              <form key={k} action={subscribe} className="rounded-2xl border border-line p-4">
                <input type="hidden" name="plan" value={k} />
                <p className="text-sm text-ink-mute">{PLANS[k].label}</p>
                <p className="mt-1 text-2xl font-bold text-heading">{PLANS[k].price} <span className="text-base font-normal text-ink-soft">{PLANS[k].every}</span></p>
                <p className="mt-1 text-xs text-ink-mute">{PLANS[k].renews}</p>
                <div className="mt-3"><Submit>{`${PLANS[k].label}, ${PLANS[k].price}`}</Submit></div>
              </form>
            ))}
          </div>
          <p className="mt-3 text-sm text-ink-soft">{W.yearlyNote}</p>
          <p className="mt-2 text-xs text-ink-mute">
            {W.cancelNote} {W.checkoutNote} <Link className="btn-link" href="/terms" target="_blank">{LEGAL_LINKS.terms}</Link>
          </p>
        </Card>
      )}
    </>
  );
}
