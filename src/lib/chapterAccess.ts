import "server-only";
import Stripe from "stripe";
import { db } from "@/lib/db";
import { appUrl } from "@/lib/email";
import { CHAPTER_PRICE } from "@/content/chapters";
import { paidSession, type CheckoutLike } from "@/lib/chapterPay";
import { isPayingMember } from "@/lib/membershipServer";

/** Payments run when the Stripe integration has put its key on the server. */
export const paymentsOn = () => !!process.env.STRIPE_SECRET_KEY;
const stripe = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

/** Opens a Stripe Checkout for the one-time unlock and remembers it, so the payment is found even if they never come back to the app. */
export async function openCheckout(u: { id: string; email: string }): Promise<string> {
  const s = await stripe().checkout.sessions.create({
    mode: "payment",
    line_items: [{ quantity: 1, price_data: { currency: "usd", unit_amount: CHAPTER_PRICE.cents, product_data: { name: CHAPTER_PRICE.product } } }],
    client_reference_id: u.id,
    customer_email: u.email,
    metadata: { userId: u.id, what: "chapters" },
    success_url: `${appUrl()}/chapters/unlocked?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl()}/chapters?pay=cancelled`,
  });
  await db.chapterAccess.upsert({ where: { userId: u.id }, create: { userId: u.id, sessionId: s.id }, update: { sessionId: s.id } });
  return s.url!;
}

/**
 * Whether this person has unlocked Chapter by chapter, or has it with a paid membership. A checkout not yet confirmed is checked with Stripe
 * (only for a day, the life of a checkout), and recorded once Stripe says it is paid.
 */
export async function hasChapterAccess(userId: string): Promise<boolean> {
  const a = await db.chapterAccess.findUnique({ where: { userId } });
  // A paid membership includes Chapter by chapter, so members never see the one-time unlock.
  if (!a?.paidAt && (await isPayingMember(userId))) return true;
  if (!a) return false;
  if (a.paidAt) return true;
  if (!a.sessionId || !paymentsOn() || Date.now() - a.updatedAt.getTime() > 864e5) return false;
  let s: CheckoutLike;
  try { s = await stripe().checkout.sessions.retrieve(a.sessionId); } catch { return false; }
  const paid = paidSession(s, userId);
  if (!paid) return false;
  await db.chapterAccess.update({ where: { userId }, data: { paidAt: new Date(), amount: paid.amount } });
  await db.auditEvent.create({ data: { actorId: userId, action: "chapters.unlocked", targetUserId: userId, detail: a.sessionId } }).catch(() => {});
  return true;
}
