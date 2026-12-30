/**
 * Membership: the free first 30 days, then a subscription to keep going.
 * DRAFT: the build team wrote these words. The prices and rules are the author's decisions (December 30, 2026):
 * $9.99 a month or $79 a year, no card to start, the trial is the first 30-day development opportunity,
 * coaching clients and cohort members don't pay through the app, people already in the app get 30 fresh days
 * when membership starts, and Chapter by chapter comes with a membership.
 */
export const MEMBERSHIP_STATUS: "draft" | "approved" = "draft";

export type Plan = "MONTHLY" | "YEARLY";

export const PLANS: Record<Plan, { cents: number; price: string; every: string; label: string; renews: string; product: string; interval: "month" | "year" }> = {
  MONTHLY: { cents: 999, price: "$9.99", every: "a month", label: "Monthly", renews: "Renews every month at $9.99 until you cancel.", product: "Both Hands on the Wheel membership, monthly", interval: "month" },
  YEARLY: { cents: 7900, price: "$79", every: "a year", label: "Yearly", renews: "Renews every year at $79 until you cancel.", product: "Both Hands on the Wheel membership, yearly", interval: "year" },
};

/** Days before the trial ends that the app starts mentioning it. */
export const ENDING_SOON_DAYS = 5;

export const MEMBERSHIP_WORDS = {
  title: "Membership",
  intro: "Your first 30-day development opportunity is free, with no card needed. After that, a membership keeps the whole app going.",
  includes: [
    "Every part of the plan: Who I am, Where I am, your development opportunity, My system and My week",
    "A new 30 days whenever you're ready, and your seasons",
    "Set the Tone, the Glove Box and Help me with this",
    "Chapter by chapter, the rest of the book, one chapter a week",
  ],
  yearlyNote: "Yearly is about a third less than paying monthly.",
  choose: "Become a member",
  cancelNote: "Cancel any time on this page. You keep everything until the end of the time you paid for, and nothing renews after that.",
  checkoutNote: "Stripe takes the payment. The app never sees your card.",
  // Where you are
  trial: (ends: string) => `Your free 30 days run through ${ends}.`,
  trialSoon: (ends: string) => `Your free 30 days end on ${ends}. Everything you've written stays with you. To keep going after that, become a member.`,
  locked: "Your free 30 days are over. Everything you wrote is still here to read and download. To keep going, become a member.",
  lockedShort: "Your free 30 days are over. Your work is here to read.",
  lockedAction: "This part needs a membership. Your free 30 days are over, and everything you wrote is still here to read.",
  member: (plan: string, date: string) => `You're a member (${plan}). It renews on ${date}.`,
  memberEnding: (date: string) => `Your membership is cancelled. You keep everything until ${date}, and nothing renews.`,
  pastDue: "Stripe couldn't take the last payment. Update your card so your membership carries on.",
  sponsored: "Your coach or program covers your membership, so there's nothing to pay here.",
  // Buttons and notices
  cancel: "Cancel my membership",
  resume: "Keep my membership",
  card: "Update my card",
  cardOff: "Card changes open once the Stripe customer page is switched on. Write to us and we'll help.",
  payOff: "Membership payments aren't set up yet.",
  paying: "One moment. Stripe is confirming your payment. Refresh this page in a minute.",
  welcome: "Welcome. You're a member, and everything is open.",
  cancelled: "Done. Your membership won't renew.",
  resumed: "Done. Your membership carries on.",
  checkoutCancelled: "No payment was taken.",
  banner: "Membership",
  bannerSoon: (date: string) => `Your free 30 days end on ${date}.`,
};

/** Plain text to simple HTML: paragraphs, with the link clickable. */
function asHtml(text: string) {
  const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const body = text.split("\n\n").map((p) => `<p>${esc(p).replace(/(https?:\/\/\S+)/g, '<a href="$1">$1</a>').replace(/\n/g, "<br>")}</p>`).join("");
  return `<div style="font-family:Georgia,serif;color:#131F35;max-width:520px;line-height:1.5">${body}</div>`;
}
const withHtml = (m: { subject: string; text: string }) => ({ ...m, html: asHtml(m.text) });

/** The two emails about the end of the free 30 days. Plain, once each, never a countdown. */
export const TRIAL_EMAILS = {
  ending: (name: string, ends: string, url: string) => withHtml({
    subject: "Your free 30 days end soon",
    text: `Hi ${name},\n\nYour free 30 days in Both Hands on the Wheel end on ${ends}. Everything you've written stays with you either way.\n\nTo keep going, become a member for $9.99 a month or $79 a year:\n${url}/membership\n\nJason Mosley\nMosley Foundry`,
  }),
  ended: (name: string, url: string) => withHtml({
    subject: "Your free 30 days are over",
    text: `Hi ${name},\n\nYour free 30 days in Both Hands on the Wheel are over. Everything you wrote is still there to read and download.\n\nWhenever you're ready to keep going, become a member here:\n${url}/membership\n\nThis is the last email about it.\n\nJason Mosley\nMosley Foundry`,
  }),
};
