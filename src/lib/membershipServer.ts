import "server-only";
import Stripe from "stripe";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/email";
import { requireUser, type CurrentUser } from "@/lib/auth";
import { accessFor, membershipStartsOn, type Access } from "@/lib/membership";
import { PLANS, type Plan } from "@/content/membership";

export const paymentsOn = () => !!process.env.STRIPE_SECRET_KEY;
const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

/** How long the app trusts what it last heard from Stripe before asking again. */
const RECHECK_MS = 12 * 36e5;

type SubLike = { id: string; status: string; cancel_at_period_end: boolean; customer: string | { id: string }; items: { data: { current_period_end?: number }[] } };

function fromStripe(s: SubLike) {
  const end = Math.max(0, ...s.items.data.map((i) => i.current_period_end ?? 0));
  return {
    status: s.status,
    stripeSubscriptionId: s.id,
    stripeCustomerId: typeof s.customer === "string" ? s.customer : s.customer.id,
    cancelAtPeriodEnd: s.cancel_at_period_end,
    paidThrough: end ? new Date(end * 1000) : null,
    checkedAt: new Date(),
  };
}

/** Asks Stripe for the subscription's current state and records it. A Stripe outage leaves the last known state in place. */
async function refresh(userId: string, subId: string) {
  try {
    const s = (await stripe().subscriptions.retrieve(subId)) as unknown as SubLike;
    return await db.membership.update({ where: { userId }, data: fromStripe(s) });
  } catch {
    return null;
  }
}

/** Who someone is to the app: open (membership hasn't started), on the trial, a member, sponsored, or view-only. */
export async function accessOf(u: { id: string; isDemo: boolean; role: string; alsoCoach: boolean }): Promise<Access> {
  const startsOn = membershipStartsOn();
  const now = new Date();
  if (!startsOn || now < startsOn || u.role !== "PARTICIPANT" || u.isDemo || u.alsoCoach) return accessFor({ now, startsOn: null, signedUp: now, firstCycleStart: null, sponsored: false, sub: null });
  let [user, m, cycle, coached, cohort] = await Promise.all([
    db.user.findUniqueOrThrow({ where: { id: u.id }, select: { createdAt: true } }),
    db.membership.findUnique({ where: { userId: u.id } }),
    db.developmentCycle.findFirst({ where: { userId: u.id }, orderBy: { startDate: "asc" }, select: { startDate: true } }),
    db.coachAssignment.count({ where: { participantId: u.id, active: true } }),
    db.cohortMember.count({ where: { userId: u.id } }),
  ]);
  if (m?.stripeSubscriptionId && paymentsOn() && (!m.checkedAt || now.getTime() - m.checkedAt.getTime() > RECHECK_MS || (m.paidThrough && m.paidThrough < now))) {
    m = (await refresh(u.id, m.stripeSubscriptionId)) ?? m;
  }
  return accessFor({
    now,
    startsOn,
    signedUp: user.createdAt,
    firstCycleStart: cycle?.startDate ?? null,
    sponsored: !!m?.sponsored || coached > 0 || cohort > 0,
    sub: m?.stripeSubscriptionId ? { status: m.status, paidThrough: m.paidThrough } : null,
  });
}

/**
 * For anything that saves: a client whose free 30 days are over, with no membership, can read the app and save nothing new.
 * Settings, Start over, Delete my account, downloads and membership itself stay open to everyone.
 */
export async function requireMember(): Promise<CurrentUser> {
  const u = await requireUser("PARTICIPANT");
  if ((await accessOf(u)).state === "LOCKED") redirect("/membership?locked=1");
  return u;
}

/** Opens a Stripe Checkout for a subscription. No trial days in Stripe: the free 30 days happen before checkout. */
export async function openSubscription(u: { id: string; email: string }, plan: Plan): Promise<string> {
  const p = PLANS[plan];
  const m = await db.membership.findUnique({ where: { userId: u.id } });
  const s = await stripe().checkout.sessions.create({
    mode: "subscription",
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: p.cents, recurring: { interval: p.interval }, product_data: { name: p.product } } }],
    client_reference_id: u.id,
    ...(m?.stripeCustomerId ? { customer: m.stripeCustomerId } : { customer_email: u.email }),
    metadata: { userId: u.id, what: "membership", plan },
    subscription_data: { metadata: { userId: u.id, plan } },
    success_url: `${appUrl()}/membership/return?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl()}/membership?pay=cancelled`,
  });
  await db.membership.upsert({ where: { userId: u.id }, create: { userId: u.id, checkoutSessionId: s.id, plan }, update: { checkoutSessionId: s.id, plan } });
  return s.url!;
}

/** After Checkout: records the subscription once Stripe says the checkout is complete, and only for the person who opened it. */
export async function confirmCheckout(userId: string, sessionId: string): Promise<boolean> {
  const m = await db.membership.findUnique({ where: { userId } });
  if (!m || !paymentsOn()) return false;
  let s: Stripe.Checkout.Session;
  try { s = await stripe().checkout.sessions.retrieve(sessionId, { expand: ["subscription"] }); } catch { return false; }
  if (s.client_reference_id !== userId || s.metadata?.what !== "membership" || s.status !== "complete" || !s.subscription || typeof s.subscription === "string") return false;
  await db.membership.update({ where: { userId }, data: { ...fromStripe(s.subscription as unknown as SubLike), checkoutSessionId: sessionId, plan: s.metadata?.plan === "YEARLY" ? "YEARLY" : "MONTHLY" } });
  await db.auditEvent.create({ data: { actorId: userId, action: "membership.started", targetUserId: userId, detail: s.metadata?.plan ?? "" } }).catch(() => {});
  return true;
}

/** Cancel at the end of the time paid for, or take the cancellation back. */
export async function setRenewal(userId: string, renew: boolean): Promise<boolean> {
  const m = await db.membership.findUnique({ where: { userId } });
  if (!m?.stripeSubscriptionId || !paymentsOn()) return false;
  const s = (await stripe().subscriptions.update(m.stripeSubscriptionId, { cancel_at_period_end: !renew })) as unknown as SubLike;
  await db.membership.update({ where: { userId }, data: fromStripe(s) });
  await db.auditEvent.create({ data: { actorId: userId, action: renew ? "membership.resumed" : "membership.cancelled", targetUserId: userId } }).catch(() => {});
  return true;
}

/** Stripe's own page for changing the card. It needs the customer page switched on in Stripe, so a failure says so. */
export async function cardPage(userId: string): Promise<string | null> {
  const m = await db.membership.findUnique({ where: { userId } });
  if (!m?.stripeCustomerId || !paymentsOn()) return null;
  try {
    const p = await stripe().billingPortal.sessions.create({ customer: m.stripeCustomerId, return_url: `${appUrl()}/membership` });
    return p.url;
  } catch {
    return null;
  }
}

/** Whether someone pays for a membership right now. Chapter by chapter comes with it. */
export async function isPayingMember(userId: string): Promise<boolean> {
  const u = await db.user.findUnique({ where: { id: userId }, select: { id: true, isDemo: true, role: true, alsoCoach: true } });
  return !!u && (await accessOf(u)).state === "MEMBER";
}
