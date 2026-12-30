/**
 * Who can use the app, worked out from dates. No database or Stripe here, so the rules can be tested on their own.
 *
 * - Membership starts on MEMBERSHIP_STARTS_ON (a date, YYYY-MM-DD, set on the server). Until then, or with it unset,
 *   nobody is asked to pay and nothing about membership shows.
 * - The free trial is the first 30-day development opportunity: it ends 30 days after the first one starts.
 *   With none started, it ends 30 days after sign-up. It never runs past 60 days from sign-up.
 * - Anyone who signed up before membership started gets at least 30 days from the start date.
 * - Coaching clients, cohort members, demo accounts and anyone an administrator marks as sponsored never pay through the app.
 * - A paid membership keeps everything open through the end of the time paid for, and while Stripe retries a failed payment.
 * - After the trial with no membership, the app is view-only: nothing is deleted, nothing new can be saved.
 */
const DAY = 864e5;

export type AccessState = "OPEN" | "TRIAL" | "MEMBER" | "SPONSORED" | "LOCKED";
export type Access = { state: AccessState; trialEndsAt: Date | null };

export type AccessInput = {
  now: Date;
  startsOn: Date | null;
  signedUp: Date;
  firstCycleStart: Date | null;
  sponsored: boolean;
  sub: { status: string; paidThrough: Date | null } | null;
};

/** The day membership starts, from the server setting. Null when it isn't set or isn't a date. */
export function membershipStartsOn(raw = process.env.MEMBERSHIP_STARTS_ON): Date | null {
  if (!raw || !/^\d{4}-\d{2}-\d{2}$/.test(raw.trim())) return null;
  const d = new Date(`${raw.trim()}T00:00:00Z`);
  return Number.isNaN(d.getTime()) ? null : d;
}

export function trialEnd(i: Pick<AccessInput, "startsOn" | "signedUp" | "firstCycleStart">): Date {
  const base = i.firstCycleStart && i.firstCycleStart >= i.signedUp ? i.firstCycleStart : i.signedUp;
  let end = new Date(Math.min(base.getTime() + 30 * DAY, i.signedUp.getTime() + 60 * DAY));
  if (i.startsOn && i.signedUp < i.startsOn) end = new Date(Math.max(end.getTime(), i.startsOn.getTime() + 30 * DAY));
  return end;
}

/** Stripe statuses that keep a membership open. past_due means Stripe is still retrying the card. */
const PAYING = new Set(["active", "trialing", "past_due"]);

export function paidUp(sub: AccessInput["sub"], now: Date): boolean {
  if (!sub || !sub.status) return false;
  if (PAYING.has(sub.status)) return true;
  return !!sub.paidThrough && sub.paidThrough > now;
}

export function accessFor(i: AccessInput): Access {
  if (!i.startsOn || i.now < i.startsOn) return { state: "OPEN", trialEndsAt: null };
  if (i.sponsored) return { state: "SPONSORED", trialEndsAt: null };
  if (paidUp(i.sub, i.now)) return { state: "MEMBER", trialEndsAt: null };
  const end = trialEnd(i);
  return { state: i.now < end ? "TRIAL" : "LOCKED", trialEndsAt: end };
}

/** Whole days left in the trial, counting today. */
export function daysLeft(end: Date, now: Date): number {
  return Math.max(0, Math.ceil((end.getTime() - now.getTime()) / DAY));
}
