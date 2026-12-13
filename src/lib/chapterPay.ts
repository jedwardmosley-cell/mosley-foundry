/** The parts of a Stripe Checkout Session the unlock looks at. */
export type CheckoutLike = { id: string; payment_status: string; client_reference_id: string | null; amount_total: number | null; metadata?: Record<string, string> | null };

/** A checkout unlocks Chapter by chapter only when Stripe says it is paid, and only for the person who opened it. */
export function paidSession(s: CheckoutLike, userId: string): { amount: number } | null {
  if (s.payment_status !== "paid") return null;
  if (s.client_reference_id !== userId) return null;
  if (s.metadata?.what && s.metadata.what !== "chapters") return null;
  return { amount: s.amount_total ?? 0 };
}
