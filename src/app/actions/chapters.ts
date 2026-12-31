"use server";
import { requireMember } from "@/lib/membershipServer";
import { z } from "zod";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parse, text } from "@/lib/validation";
import { CHAPTER_COUNT } from "@/content/chapters";
import { chapterState, nextMonday, restartFrom } from "@/lib/chapters";
import { keepChapterNote } from "@/lib/chapterNotes";
import { mondayOf } from "@/lib/dates";
import { hasChapterAccess, openCheckout, paymentsOn } from "@/lib/chapterAccess";

const participant = () => requireMember(); // saving needs the trial or a membership
const anyParticipant = () => requireUser("PARTICIPANT"); // open to everyone, even view-only
const back = (fd: FormData) => (fd.get("back") === "/dashboard" ? "/dashboard" : "/chapters");
const refresh = () => { revalidatePath("/chapters"); revalidatePath("/dashboard"); revalidatePath("/reflect"); };

/** Start, or pick up again: chapter 1 (or the first not looked back on) opens on the next Monday. Look backs are kept. */
export async function startChapters(fd: FormData) {
  const u = await participant();
  const had = await db.chapterPath.findUnique({ where: { userId: u.id } });
  const st = had ? chapterState(had) : null;
  const startedOn = st?.next && st.next > 1 ? restartFrom(st.next) : nextMonday();
  await db.chapterPath.upsert({ where: { userId: u.id }, create: { userId: u.id, startedOn }, update: { status: "ACTIVE", startedOn } });
  refresh();
  redirect("/chapters?started=1");
}

/** No book: pay once, through Stripe, to open the chapters in the app. Someone who has already paid goes straight to the chapters. */
export async function unlockChapters() {
  const u = await participant();
  if (await hasChapterAccess(u.id)) redirect("/chapters");
  if (!paymentsOn()) redirect("/chapters?pay=off");
  redirect(await openCheckout(u));
}

/** "Not now": Today stops offering it. It stays a tap away under More. */
export async function laterChapters(fd: FormData) {
  const u = await anyParticipant();
  await db.chapterPath.upsert({ where: { userId: u.id }, create: { userId: u.id, status: "LATER" }, update: { status: "LATER" } });
  refresh();
  redirect(back(fd));
}

export async function stopChapters() {
  const u = await anyParticipant();
  await db.chapterPath.updateMany({ where: { userId: u.id }, data: { status: "STOPPED" } });
  refresh();
  redirect("/chapters");
}

/** How a chapter's Road Test went. Saving it moves them on to the next chapter when its week comes. */
export async function saveChapterNote(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ chapter: z.coerce.number().int().min(1).max(CHAPTER_COUNT), note: text(4000) }), fd);
  await keepChapterNote(u.id, d.chapter, d.note);
  refresh();
  redirect(`${back(fd)}?looked=${d.chapter}#chapter-${d.chapter}`);
}

/** An administrator starts Chapter by chapter for a whole cohort, from a Monday they pick. Each person's look backs are kept. */
export async function startCohortChapters(fd: FormData) {
  const a = await requireUser("ADMIN");
  const d = parse(z.object({ cohortId: z.string(), startsOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/) }), fd);
  const cohort = await db.cohort.findFirst({ where: { id: d.cohortId, orgId: a.orgId ?? "__none__" }, include: { members: { where: { role: "PARTICIPANT" } } } });
  if (!cohort) throw new Error("Not found");
  const startedOn = mondayOf(new Date(`${d.startsOn}T12:00:00`));
  for (const m of cohort.members) {
    await db.chapterPath.upsert({
      where: { userId: m.userId },
      create: { userId: m.userId, startedOn, cohortId: cohort.id },
      update: { status: "ACTIVE", startedOn, cohortId: cohort.id },
    });
  }
  revalidatePath(`/admin/cohorts/${cohort.id}`);
  redirect(`/admin/cohorts/${cohort.id}?chapters=1`);
}
