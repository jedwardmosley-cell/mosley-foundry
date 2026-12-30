import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { confirmCheckout } from "@/lib/membershipServer";

/** Stripe sends people here after Checkout. The subscription is confirmed with Stripe before anything opens. */
export async function GET(req: Request) {
  const u = await requireUser("PARTICIPANT");
  const id = new URL(req.url).searchParams.get("session_id") ?? "";
  const ok = id ? await confirmCheckout(u.id, id) : false;
  redirect(ok ? "/membership?welcome=1" : "/membership?pay=pending");
}
