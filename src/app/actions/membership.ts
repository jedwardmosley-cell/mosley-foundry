"use server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { audit } from "@/lib/access";
import { accessOf, cardPage, openSubscription, paymentsOn, setRenewal } from "@/lib/membershipServer";

/** Become a member: straight to Stripe Checkout for the plan chosen. */
export async function subscribe(fd: FormData) {
  const u = await requireUser("PARTICIPANT");
  const plan = fd.get("plan") === "YEARLY" ? "YEARLY" : "MONTHLY";
  if (!paymentsOn()) redirect("/membership?pay=off");
  const a = await accessOf(u);
  if (a.state === "MEMBER" || a.state === "SPONSORED") redirect("/membership");
  redirect(await openSubscription(u, plan));
}

export async function cancelMembership() {
  const u = await requireUser("PARTICIPANT");
  const ok = await setRenewal(u.id, false);
  revalidatePath("/membership");
  redirect(ok ? "/membership?done=cancelled" : "/membership?pay=off");
}

export async function resumeMembership() {
  const u = await requireUser("PARTICIPANT");
  const ok = await setRenewal(u.id, true);
  revalidatePath("/membership");
  redirect(ok ? "/membership?done=resumed" : "/membership?pay=off");
}

export async function updateCard() {
  const u = await requireUser("PARTICIPANT");
  const url = await cardPage(u.id);
  redirect(url ?? "/membership?card=off");
}

/** An administrator marks someone as sponsored (someone else pays), or takes it back. */
export async function setSponsored(fd: FormData) {
  const a = await requireUser("ADMIN");
  const userId = String(fd.get("userId") ?? "");
  const on = fd.get("on") === "1";
  const u = await db.user.findFirst({ where: { id: userId, role: "PARTICIPANT", isDemo: a.isDemo } });
  if (!u) redirect("/admin/people");
  await db.membership.upsert({ where: { userId }, create: { userId, sponsored: on, sponsoredBy: on ? a.name : "" }, update: { sponsored: on, sponsoredBy: on ? a.name : "" } });
  await audit(a, on ? "admin.membership_sponsored" : "admin.membership_unsponsored", userId);
  revalidatePath("/admin/people");
  redirect(`/admin/people#u-${userId}`);
}
