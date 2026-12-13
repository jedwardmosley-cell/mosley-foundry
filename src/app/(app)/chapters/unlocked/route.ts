import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { hasChapterAccess } from "@/lib/chapterAccess";
import { nextMonday } from "@/lib/chapters";
import { appUrl } from "@/lib/email";

/** Stripe sends them back here after paying. Once the payment is confirmed, Chapter by chapter starts on the next Monday (unless it is already running). */
export async function GET() {
  const u = await getCurrentUser();
  const to = (q: string) => NextResponse.redirect(`${appUrl()}/chapters${q}`, 303);
  if (!u) return NextResponse.redirect(`${appUrl()}/login`, 303);
  if (!(await hasChapterAccess(u.id))) return to("?pay=pending");
  const path = await db.chapterPath.findUnique({ where: { userId: u.id } });
  // Not started yet, or put off with "Not now": it starts on the next Monday. A stopped path waits for them to pick it up again.
  if (!path || path.status === "LATER") {
    await db.chapterPath.upsert({ where: { userId: u.id }, create: { userId: u.id, startedOn: nextMonday() }, update: { status: "ACTIVE", startedOn: nextMonday() } });
  }
  return to("?unlocked=1");
}
