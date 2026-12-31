"use server";
import { requireMember } from "@/lib/membershipServer";
import { FORGE_LINES, withPrefix } from "@/content/forgeLines";
import { z } from "zod";
import { parseDays } from "@/lib/schedule";
import { validTimezone } from "@/lib/reminders";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { bool, parse, pillarKey, score, text } from "@/lib/validation";
import { addDays, ymd } from "@/lib/dates";
import { todayIn } from "@/lib/zone";
import { zoneOf } from "@/lib/userZone";
import { PATHWAYS, BLUEPRINT_AREAS, RELATIONSHIP_ROLES, DAY30_DECISIONS, SEASON_DECISIONS, type Day30Decision } from "@/content/program";
import { seasonForNewCycle } from "@/lib/season";
import { activeFocuses } from "@/lib/focusData";
import { freeSlot } from "@/lib/focus";
import type { PillarKey } from "@/content/types";
import { SHARE_SCOPES, audit } from "@/lib/access";
import { CHECKIN_TAGS } from "@/content/options";
import { keepChapterNote } from "@/lib/chapterNotes";

const participant = () => requireMember(); // saving needs the trial or a membership
const anyParticipant = () => requireUser("PARTICIPANT"); // open to everyone, even view-only
/** True when the form was sent from the guided first session, which takes the client on to the next step. */
const fromStart = (fd: FormData) => fd.get("next") === "/start";

// ---------- Onboarding and profile ----------

export async function choosePathway(fd: FormData) {
  const u = await participant();
  const { pathway } = parse(z.object({ pathway: z.enum(Object.keys(PATHWAYS) as [keyof typeof PATHWAYS]) }), fd);
  const before = await db.profile.findUnique({ where: { userId: u.id }, select: { onboardedAt: true } });
  await db.profile.upsert({
    where: { userId: u.id },
    create: { userId: u.id, pathway, onboardedAt: new Date() },
    update: { pathway, onboardedAt: new Date() },
  });
  // New clients go into the guided first session. Someone changing pathway later goes back to the assessment.
  redirect(before?.onboardedAt ? "/assessment" : "/start");
}

export async function saveStatement(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ destination: text(3000), lineO: text(1500), why: text(1500), lineG: text(1500), lineE: text(1500), forgeStatement: text(3000) }), fd);
  // Each line's fixed start ("I am", "I notice", ...) is added here. An older answer that never had it is saved as written.
  for (const l of FORGE_LINES) if (fd.get(`${l.field}__p`) === "1") d[l.field] = withPrefix(l.prefix, d[l.field]);
  await db.profile.update({ where: { userId: u.id }, data: d });
  revalidatePath("/plan");
  revalidatePath("/dashboard");
  if (fromStart(fd)) redirect("/start?step=2");
}

// ---------- FORGE: choosing the rule to work on (the check itself is in actions/distance.ts) ----------

export async function setPriority(fd: FormData) {
  const u = await participant();
  const { pillar } = parse(z.object({ pillar: pillarKey }), fd);
  await db.profile.update({ where: { userId: u.id }, data: { priorityPillar: pillar } });
  await db.developmentGoal.updateMany({ where: { userId: u.id }, data: { isPriority: false } });
  const existing = await db.developmentGoal.findFirst({ where: { userId: u.id, pillar, status: "ACTIVE" } });
  if (existing) await db.developmentGoal.update({ where: { id: existing.id }, data: { isPriority: true } });
  else await db.developmentGoal.create({ data: { userId: u.id, pillar, isPriority: true } });
  // Next comes their focus: one or two things to work on.
  if (fromStart(fd)) redirect("/start?step=3");
  const working = await db.developmentCycle.count({ where: { userId: u.id, status: "ACTIVE" } });
  redirect(working ? "/focus" : `/cycle/new?pillar=${pillar}`);
}

// ---------- FORGE plan (development goals) ----------

const planSchema = z.object({
  pillar: pillarKey,
  whereNow: text(1500), whereWant: text(1500),
  segmentKey: z.string().max(4).optional(),
});

export async function saveGoal(fd: FormData) {
  const u = await participant();
  const d = parse(planSchema, fd);
  const existing = await db.developmentGoal.findFirst({ where: { userId: u.id, pillar: d.pillar, status: "ACTIVE", segmentKey: d.segmentKey ?? null } });
  if (existing) await db.developmentGoal.update({ where: { id: existing.id }, data: d });
  else await db.developmentGoal.create({ data: { ...d, userId: u.id } });
  revalidatePath("/plan");
  revalidatePath("/road");
  revalidatePath("/pathway");
}

// ---------- Discipline by Design: My system ----------

const commitmentSchema = z.object({
  area: z.enum(BLUEPRINT_AREAS.map((a) => a.key) as [string, ...string[]]),
  title: z.string().trim().min(1, "Pick an option or write your own").max(200),
  detail: text(1500),
  cadence: z.enum(["DAILY", "WEEKLY", "MONTHLY", "QUARTERLY", "ONCE"]),
  when: text(120),
  whenDays: text(40),
  whenTime: z.string().regex(/^(\d{2}:\d{2})?$/).default(""),
  startsOn: z.string().optional(),
});

const fmtTime = (t: string) => {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
};

export async function addCommitment(fd: FormData) {
  const u = await participant();
  const { whenDays, whenTime, ...d } = parse(commitmentSchema, fd);
  if (!d.when) d.when = [whenDays, fmtTime(whenTime)].filter(Boolean).join(", ");
  const days = parseDays(whenDays).join(",");
  await db.commitment.create({
    data: { ...d, days, time: whenTime, userId: u.id, startsOn: d.startsOn ? new Date(d.startsOn + "T12:00:00") : null },
  });
  revalidatePath("/road");
  // Each save gets its own address, so the next screen of the kickoff opens at the top.
  if (fromStart(fd)) redirect(`/start?step=4&saved=${d.area.toLowerCase()}`);
}

/** Sets a routine's days and time, so it can go on the calendar. The rest of the routine is kept. */
export async function updateCommitmentSchedule(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), whenDays: text(40), whenTime: z.string().regex(/^(\d{2}:\d{2})?$/).default("") }), fd);
  const days = parseDays(d.whenDays);
  const when = [d.whenDays, fmtTime(d.whenTime)].filter(Boolean).join(", ");
  await db.commitment.updateMany({ where: { id: d.id, userId: u.id }, data: { days: days.join(","), time: d.whenTime, when } });
  revalidatePath("/road");
}

/**
 * Today's answer for a routine: did it, or didn't. Tapping the chosen answer again takes it back.
 * The day is always the client's own today, so the record is made on the day and never filled in later.
 */
export async function logRoutine(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), did: z.enum(["1", "0", ""]) }), fd);
  const c = await db.commitment.findFirst({ where: { id: d.id, userId: u.id, active: true }, select: { id: true } });
  if (!c) throw new Error("Not found");
  const date = todayIn(await zoneOf(u)).date;
  const key = { commitmentId_date: { commitmentId: c.id, date } };
  if (d.did === "") await db.routineLog.deleteMany({ where: { commitmentId: c.id, date } });
  else await db.routineLog.upsert({ where: key, create: { userId: u.id, commitmentId: c.id, date, did: d.did === "1" }, update: { did: d.did === "1" } });
  revalidatePath("/dashboard");
  revalidatePath("/reflect");
}

// ---------- What I'm stopping (a fast, in the Renewal edition) ----------

const ymdField = z.string().regex(/^(\d{4}-\d{2}-\d{2})?$/).default("");

/** Starts today, in the client's own day. An end date is optional and can't be before today. */
export async function addFast(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ title: z.string().trim().min(1).max(200), endsOn: ymdField }), fd);
  const today = todayIn(await zoneOf(u)).date;
  await db.fast.create({ data: { userId: u.id, title: d.title, startsOn: today, endsOn: d.endsOn && d.endsOn >= today ? d.endsOn : "" } });
  revalidatePath("/road");
  revalidatePath("/dashboard");
}

/** Today's answer: kept it, or slipped. Tapping the chosen answer again takes it back. Only today, so the record is made on the day. */
export async function logFast(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), kept: z.enum(["1", "0", ""]) }), fd);
  const today = todayIn(await zoneOf(u)).date;
  const f = await db.fast.findFirst({ where: { id: d.id, userId: u.id, endedOn: "" }, select: { id: true } });
  if (!f) throw new Error("Not found");
  if (d.kept === "") await db.fastLog.deleteMany({ where: { fastId: f.id, date: today } });
  else await db.fastLog.upsert({ where: { fastId_date: { fastId: f.id, date: today } }, create: { userId: u.id, fastId: f.id, date: today, kept: d.kept === "1" }, update: { kept: d.kept === "1" } });
  revalidatePath("/dashboard");
  revalidatePath("/reflect");
}

/** Ends it today. Its days stay on record; it moves to Finished. */
export async function endFast(fd: FormData) {
  const u = await participant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  const today = todayIn(await zoneOf(u)).date;
  await db.fast.updateMany({ where: { id, userId: u.id, endedOn: "" }, data: { endedOn: today } });
  revalidatePath("/road");
  revalidatePath("/dashboard");
}

/** Deletes it and its answers for good. Only from the Finished list, where the client chose to. */
export async function deleteFast(fd: FormData) {
  const u = await anyParticipant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  await db.fast.deleteMany({ where: { id, userId: u.id } });
  revalidatePath("/road");
}

export async function removeCommitment(fd: FormData) {
  const u = await participant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  await db.commitment.updateMany({ where: { id, userId: u.id }, data: { active: false } });
  revalidatePath("/road");
}

// ---------- Accountability network ----------

/** Makes someone already on the list the client's accountability partner (kickoff, step 4). Nothing else about them changes. */
export async function makeAccountabilityPartner(fd: FormData) {
  const u = await participant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  await db.relationship.updateMany({ where: { id, ownerId: u.id, active: true }, data: { role: "ACCOUNTABILITY_PARTNER" } });
  revalidatePath("/road");
  revalidatePath("/road");
  if (fromStart(fd)) redirect("/start?step=4&saved=partner");
}

const relSchema = z.object({
  name: z.string().trim().min(1).max(120),
  role: z.enum(Object.keys(RELATIONSHIP_ROLES) as [string, ...string[]]),
  purpose: text(1000),
  cadenceDays: z.coerce.number().int().min(1).max(365),
  nextCheckIn: z.string().optional(),
  email: z.string().trim().toLowerCase().email().optional().or(z.literal("")),
});

export async function addRelationship(fd: FormData) {
  const u = await participant();
  const d = parse(relSchema, fd);
  await db.relationship.create({
    data: {
      ownerId: u.id, name: d.name, role: d.role, purpose: d.purpose, cadenceDays: d.cadenceDays,
      email: d.email || null,
      nextCheckIn: d.nextCheckIn ? new Date(d.nextCheckIn + "T12:00:00") : addDays(new Date(), d.cadenceDays),
    },
  });
  revalidatePath("/road");
  if (fromStart(fd)) redirect("/start?step=4&saved=partner");
}

export async function logRelationshipCheckIn(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), happened: bool, lessons: text(), agreedActions: text(), occurredOn: z.string().optional() }), fd);
  const rel = await db.relationship.findFirst({ where: { id: d.id, ownerId: u.id } });
  if (!rel) throw new Error("Not found");
  const on = d.occurredOn ? new Date(d.occurredOn + "T12:00:00") : new Date();
  await db.relationshipCheckIn.create({
    data: { relationshipId: rel.id, occurredOn: on, happened: d.happened, lessons: d.lessons, agreedActions: d.agreedActions },
  });
  await db.relationship.update({ where: { id: rel.id }, data: { nextCheckIn: addDays(on, rel.cadenceDays) } });
  revalidatePath("/road");
}

export async function removeRelationship(fd: FormData) {
  const u = await participant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  await db.relationship.updateMany({ where: { id, ownerId: u.id }, data: { active: false } });
  revalidatePath("/road");
}

/** Creates an invitation link. Accepting links the two accounts; it grants no access to development records. */
export async function createInvite(fd: FormData) {
  const u = await participant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  const token = randomBytes(18).toString("base64url");
  const n = await db.relationship.updateMany({ where: { id, ownerId: u.id }, data: { inviteToken: token, inviteStatus: "PENDING" } });
  if (!n.count) throw new Error("Not found");
  revalidatePath("/road");
}

export async function acceptInvite(fd: FormData) {
  const u = await requireUser();
  const { token, decision } = parse(z.object({ token: z.string(), decision: z.enum(["ACCEPT", "DECLINE"]) }), fd);
  const rel = await db.relationship.findUnique({ where: { inviteToken: token } });
  if (!rel || rel.inviteStatus !== "PENDING" || rel.ownerId === u.id) redirect("/");
  await db.relationship.update({
    where: { id: rel.id },
    data: decision === "ACCEPT" ? { linkedUserId: u.id, inviteStatus: "ACCEPTED", inviteToken: null } : { inviteStatus: "DECLINED", inviteToken: null },
  });
  redirect("/");
}

// ---------- 30-day cycle ----------

const startCycleSchema = z.object({ pillar: z.union([pillarKey, z.literal("")]).default(""), kind: z.enum(["RESPOND", "BUILD"]).default("BUILD"), focus: text(500), template: z.enum(["WORKBOOK_30", "NIRS_30"]), startDate: z.string().optional(), season: z.enum(["new", "continue", ""]).default(""), role: text(80), title: text(160), source: z.enum(["WATCH", "FEEDBACK", "COACH", "OWN", ""]).default(""), replace: z.string().optional(), next: z.enum(["start", ""]).default("") });

export async function startCycle(fd: FormData) {
  const u = await participant();
  const { season: seasonChoice, role, title, source, replace, next, ...d } = parse(startCycleSchema, fd);
  // One or two development opportunities, and that's it. A new development opportunity takes the free slot; with two in progress it must replace one.
  const active = await activeFocuses(u.id);
  let slot = freeSlot(active);
  if (!slot) {
    const out = active.find((c) => c.id === replace);
    if (!out) redirect(`/cycle/new?full=1`);
    await db.developmentCycle.update({ where: { id: out.id }, data: { status: "STOPPED" } });
    slot = out.slot as 1 | 2;
  }
  // One role per 30 days. A new role here also becomes the role in Who I am.
  if (role) await db.identityProfile.updateMany({ where: { userId: u.id, NOT: { role } }, data: { role } });
  // Where the focus came from: feedback, the coach, or the client's own pick.
  const from = source || "OWN";
  // A season follows the first development opportunity only.
  const season = slot === 1 ? seasonChoice : "";
  const s = await seasonForNewCycle(u.id, season);
  // Month 2 or 3 of a season starts from last month's week 1 answers. The client reviews them in
  // week 1 setup and sends the plan again; last month's person is already picked.
  const last = s.seasonId && s.seasonMonth && s.seasonMonth > 1
    ? await db.developmentCycle.findFirst({ where: { userId: u.id, seasonId: s.seasonId }, orderBy: { startDate: "desc" } })
    : null;
  const carried = last && (last.situation || last.newResponse)
    ? {
        situation: last.situation, feeling: last.feeling, oldResponse: last.oldResponse, newResponse: last.newResponse || d.focus, gap: last.gap, ifThen: last.ifThen, plan: last.plan,
        firstGuess: JSON.stringify({ situation: last.situation, feeling: last.feeling, oldResponse: last.oldResponse, newResponse: last.newResponse, gap: last.gap, ifThen: last.ifThen }),
        partnerId: last.partnerId, shareFeeling: last.shareFeeling, shareOld: last.shareOld, shareGap: last.shareGap,
      }
    : { newResponse: d.focus };
  await db.developmentCycle.create({
    data: { userId: u.id, role, slot, title: title || last?.title || "", source: from, seasonId: s.seasonId, seasonMonth: s.seasonMonth, pillar: d.pillar, kind: last?.kind ?? d.kind, focus: carried.newResponse || d.focus, template: d.template, startDate: d.startDate ? new Date(d.startDate + "T00:00:00") : new Date(new Date().toDateString()), ...carried },
  });
  // Week 1 setup comes next: the situation, the feeling, the old and new response, the gap, then who knows your plan.
  void next;
  redirect("/cycle/setup?step=1");
}

const STATUS = z.enum(["DONE", "PARTIAL", "NOT_YET"]);
const checkInSchema = z.object({
  status: STATUS.optional(),
  status2: STATUS.optional(),
  note: text(1000),
  reflection: text(3000),
  shared: bool,
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  identityActed: z.enum(["YES", "PARTLY", "NOT_YET", ""]).default(""),
  identityNote: text(500),
});

/** The day's check-in, in one save: an answer for each development opportunity (status for slot 1, status2 for slot 2), and the day's detail once. */
export async function logCheckIn(fd: FormData) {
  const u = await participant();
  const d = parse(checkInSchema, fd);
  if (!d.status && !d.status2) throw new Error("Choose Done, Partial or Not yet.");
  const allowed = new Set(CHECKIN_TAGS.options);
  const tags = JSON.stringify(fd.getAll("tags").map(String).filter((t) => allowed.has(t)));
  const date = d.date ?? ymd();
  const [one, two] = await Promise.all([
    d.status ? db.developmentCycle.findFirst({ where: { userId: u.id, status: "ACTIVE", slot: 1 }, orderBy: { startDate: "desc" } }) : null,
    d.status2 ? db.developmentCycle.findFirst({ where: { userId: u.id, status: "ACTIVE", slot: 2 }, orderBy: { startDate: "desc" } }) : null,
  ]);
  if (d.status2 && !two) throw new Error("No second development opportunity in progress.");
  const focusData = {
    ...(d.status ? { status: d.status, cycleId: one?.id ?? null } : {}),
    ...(d.status2 ? { status2: d.status2, cycle2Id: two!.id } : {}),
  };
  const detail = { note: d.note, reflection: d.reflection, shared: d.shared, tags, ...(fd.has("identityActed") ? { identityActed: d.identityActed, identityNote: d.identityNote } : {}) };
  await db.dailyCheckIn.upsert({
    where: { userId_date: { userId: u.id, date } },
    create: { userId: u.id, date, status: "", ...focusData, ...detail },
    update: { ...focusData, ...detail },
  });
  revalidatePath("/dashboard");
  revalidatePath("/cycle");
  // Back to Today with today's dash filling in on the center line.
  redirect("/dashboard?checked=1");
}

export async function saveWeek(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), week: z.coerce.number().int().min(1).max(4), note: text(4000), status: z.enum(["DONE", "PARTIAL", "NOT_YET", ""]).default("") }), fd);
  const c = await db.developmentCycle.findFirst({ where: { id: d.id, userId: u.id } });
  if (!c) throw new Error("Not found");
  const notes = JSON.parse(c.weekNotes);
  const status = JSON.parse(c.weekStatus);
  notes[d.week] = d.note;
  if (d.status) status[d.week] = d.status;
  await db.developmentCycle.update({ where: { id: c.id }, data: { weekNotes: JSON.stringify(notes), weekStatus: JSON.stringify(status) } });
  revalidatePath("/cycle");
}

export async function completeCycle(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), finalReview: text(6000).optional().default(""), decision: z.enum(Object.keys(DAY30_DECISIONS) as [Day30Decision, ...Day30Decision[]]) }), fd);
  const c = await db.developmentCycle.findFirst({ where: { id: d.id, userId: u.id } });
  if (!c) throw new Error("Not found");
  await db.developmentCycle.update({
    where: { id: c.id },
    data: { finalReview: d.finalReview, decision: d.decision, status: "COMPLETED", completedAt: new Date() },
  });
  revalidatePath("/", "layout");
  const q = (x: Record<string, string>) => new URLSearchParams(x).toString();
  if (d.decision === "NEXT_SAME") redirect(`/cycle/new?${q({ season: "continue", pillar: c.pillar, focus: c.focus, title: c.title })}`);
  if (d.decision === "NEXT_OTHER") redirect(`/cycle/new?${q({ season: "continue" })}`);
  if (d.decision === "END_SEASON" || d.decision === "SEASON_REVIEW") redirect("/season");
  redirect(d.decision === "NEW_CYCLE" ? "/cycle/new" : "/history");
}

// ---------- Weekly reflection ----------

export async function saveWeekly(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ weekOf: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), built: text(), avoided: text(), nextWeek: text(), didIt: z.enum(["YES", "PARTIAL", "NOT_YET", ""]).default(""), actedLike: z.enum(["YES", "MOSTLY", "NOT_YET", ""]).default(""), watchNote: text(1500), shared: bool, held: z.string().optional() }), fd);
  const mine = new Set((await db.commitment.findMany({ where: { userId: u.id, active: true }, select: { id: true } })).map((c) => c.id));
  const { held: _ignored, ...rest } = d;
  void _ignored;
  const record = { ...rest, held: JSON.stringify(fd.getAll("held").map(String).filter((id) => mine.has(id))) };
  await db.weeklyReflection.upsert({
    where: { userId_weekOf: { userId: u.id, weekOf: d.weekOf } },
    create: { ...record, userId: u.id },
    update: record,
  });
  await saveLookAgain(u.id, fd);
  // Chapter by chapter: how this week's Road Test went, when it was asked.
  const chapterN = Number(fd.get("chapter_n"));
  if (chapterN) await keepChapterNote(u.id, chapterN, String(fd.get("chapter_note") ?? "").slice(0, 4000));
  revalidatePath("/chapters");
  revalidatePath("/reflect");
  revalidatePath("/dashboard");
  // Back to the top of My week, where a notice says it went through.
  redirect("/reflect?saved=1#saved");
}

const lookSchema = z.object({
  look_week: z.coerce.number().int().min(2).max(4),
  look_real: z.enum(["YES", "CLOSE", "NO", ""]).default(""),
  look_situation: text(1500),
  look_feeling: text(1500),
  look_working: z.enum(["YES", "PARTLY", "NOT_YET", ""]).default(""),
  look_gap: z.enum(["SMALLER", "SAME", "BIGGER", ""]).default(""),
  look_note: text(1500),
  look_keep: text(1500),
  look_routine: bool,
});

/**
 * Weeks 2 to 4 of the 30 days come back to the week 1 answers. Week 2 can change the situation or
 * the feeling; the first guess is kept. Week 4 can put what keeps it going onto My system.
 */
async function saveLookAgain(userId: string, fd: FormData) {
  if (!fd.get("look_week")) return;
  const d = lookSchema.safeParse(Object.fromEntries(fd));
  if (!d.success) return;
  const c = await db.developmentCycle.findFirst({ where: { userId, status: "ACTIVE" }, orderBy: { startDate: "desc" } });
  if (!c) return;
  const w = d.data;
  const answers = JSON.parse(c.weekAnswers || "{}") as Record<string, Record<string, string | boolean>>;
  const prev = answers[String(w.look_week)] ?? {};
  const data: Record<string, string> = {};
  if (w.look_week === 2) {
    answers["2"] = { ...prev, real: w.look_real, note: w.look_note };
    if (w.look_situation && w.look_situation !== c.situation) data.situation = w.look_situation;
    if (w.look_feeling && w.look_feeling !== c.feeling) data.feeling = w.look_feeling;
  } else if (w.look_week === 3) {
    answers["3"] = { ...prev, working: w.look_working, gap: w.look_gap, note: w.look_note };
  } else {
    answers["4"] = { ...prev, keep: w.look_keep };
    if (w.look_routine && w.look_keep) {
      const title = w.look_keep.slice(0, 200), detail = "From my 30 days";
      const exists = await db.commitment.findFirst({ where: { userId, active: true, title, detail } });
      if (!exists) await db.commitment.create({ data: { userId, area: "ROUTINES", title, detail, cadence: "WEEKLY" } });
    }
  }
  await db.developmentCycle.update({ where: { id: c.id }, data: { ...data, weekAnswers: JSON.stringify(answers) } });
}

/** "Not this week": the send prompt after a weekly reflection goes away for that week. */
export async function skipWeekSend(fd: FormData) {
  const u = await participant();
  const week = String(fd.get("week") ?? "");
  const c = await db.developmentCycle.findFirst({ where: { userId: u.id, status: { in: ["ACTIVE", "COMPLETED"] } }, orderBy: { startDate: "desc" } });
  if (!c || !["2", "3", "4", "30"].includes(week)) return;
  const answers = JSON.parse(c.weekAnswers || "{}") as Record<string, Record<string, unknown>>;
  answers[week] = { ...(answers[week] ?? {}), skipSend: true };
  await db.developmentCycle.update({ where: { id: c.id }, data: { weekAnswers: JSON.stringify(answers) } });
  revalidatePath("/reflect");
  revalidatePath("/cycle");
}

// ---------- Private journal (never shareable) ----------

export async function addJournal(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ title: text(200), body: z.string().trim().min(1).max(20000) }), fd);
  await db.journalEntry.create({ data: { ...d, userId: u.id } });
  revalidatePath("/journal");
}

export async function deleteJournal(fd: FormData) {
  const u = await anyParticipant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  await db.journalEntry.deleteMany({ where: { id, userId: u.id } });
  revalidatePath("/journal");
}

// ---------- Sharing ----------

export async function setShare(fd: FormData) {
  const u = await anyParticipant();
  const d = parse(z.object({ coachId: z.string(), scope: z.enum(Object.keys(SHARE_SCOPES) as [string, ...string[]]), on: bool }), fd);
  const assigned = await db.coachAssignment.findUnique({ where: { coachId_participantId: { coachId: d.coachId, participantId: u.id } } });
  if (!assigned?.active) throw new Error("You can only share with your assigned coach.");
  if (d.on) {
    await db.shareGrant.upsert({
      where: { ownerId_granteeId_scope: { ownerId: u.id, granteeId: d.coachId, scope: d.scope } },
      create: { ownerId: u.id, granteeId: d.coachId, scope: d.scope },
      update: {},
    });
  } else {
    await db.shareGrant.deleteMany({ where: { ownerId: u.id, granteeId: d.coachId, scope: d.scope } });
  }
  revalidatePath("/sharing");
}

export async function toggleEntryShared(fd: FormData) {
  const u = await anyParticipant();
  const d = parse(z.object({ kind: z.enum(["checkin", "weekly", "exercise"]), id: z.string(), shared: bool }), fd);
  if (d.kind === "checkin") await db.dailyCheckIn.updateMany({ where: { id: d.id, userId: u.id }, data: { shared: d.shared } });
  if (d.kind === "weekly") await db.weeklyReflection.updateMany({ where: { id: d.id, userId: u.id }, data: { shared: d.shared } });
  if (d.kind === "exercise") await db.assignedExercise.updateMany({ where: { id: d.id, participantId: u.id }, data: { responseShared: d.shared } });
  revalidatePath("/history");
  revalidatePath("/coaching");
  revalidatePath("/reflect");
}

// ---------- Settings ----------

export async function saveSettings(fd: FormData) {
  const u = await anyParticipant();
  const d = parse(z.object({
    remindersOn: bool,
    reminderTime: z.string().regex(/^\d{2}:\d{2}$/),
    reminderDays: z.string().regex(/^[0-6](,[0-6])*$/).or(z.literal("")),
    reminderBy: z.enum(["EMAIL", "CALENDAR", "BOTH"]).default("EMAIL"),
    weeklyOn: bool,
    weeklySlot: z.enum(["SUN_PM", "MON_AM"]).default("SUN_PM"),
    timezone: z.string().max(64).default(""),
    aiEnabled: bool,
    aiRetentionDays: z.coerce.number().int().min(1).max(365),
  }), fd);
  const { timezone, ...rest } = d;
  await db.profile.update({ where: { userId: u.id }, data: { ...rest, ...(validTimezone(timezone) ? { timezone } : {}) } });
  // Shorten retention on existing conversations to match.
  const convos = await db.aiConversation.findMany({ where: { userId: u.id } });
  for (const c of convos) {
    const cap = addDays(c.createdAt, d.aiRetentionDays);
    if (cap < c.expiresAt) await db.aiConversation.update({ where: { id: c.id }, data: { expiresAt: cap } });
  }
  revalidatePath("/settings");
}

/** Turns on the private calendar link, or gives it a new address so the old one stops working. */
export async function setCalendarLink(fd: FormData) {
  const u = await anyParticipant();
  const { mode } = parse(z.object({ mode: z.enum(["ON", "RESET", "OFF"]) }), fd);
  await db.profile.update({ where: { userId: u.id }, data: { calendarToken: mode === "OFF" ? null : randomBytes(24).toString("base64url") } });
  revalidatePath("/settings");
}

// ---------- EQ-i development priorities (manual entry only) ----------

/** Opting in or out of the EQ-i layer. Opting out hides it and keeps the entries. */
export async function setEqiEnabled(fd: FormData) {
  const u = await participant();
  const { on } = parse(z.object({ on: bool }), fd);
  await db.profile.update({ where: { userId: u.id }, data: { eqiEnabled: on } });
  revalidatePath("/feedback", "layout");
  revalidatePath("/pathway");
  revalidatePath("/dashboard");
}

const eqiPillar = z.enum(["F", "O", "R", "G", "E", ""]).default("");

export async function addEqi(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ label: z.string().trim().min(1).max(200), note: text(1500), practice: text(1500), pillar: eqiPillar, feedbackId: z.string().optional() }), fd);
  const feedback = d.feedbackId ? await db.feedback.findFirst({ where: { id: d.feedbackId, userId: u.id }, select: { id: true } }) : null;
  await db.eqiPriority.create({ data: { label: d.label, note: d.note, practice: d.practice, pillar: d.pillar || null, userId: u.id, feedbackId: feedback?.id ?? null } });
  await db.profile.update({ where: { userId: u.id }, data: { eqiEnabled: true } });
  revalidatePath("/feedback", "layout");
}

export async function updateEqi(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), practice: text(1500), pillar: eqiPillar }), fd);
  await db.eqiPriority.updateMany({ where: { id: d.id, userId: u.id }, data: { practice: d.practice, pillar: d.pillar || null } });
  revalidatePath("/feedback", "layout");
  revalidatePath("/dashboard");
}

/** Puts the practice for an EQ-i priority onto My system as a daily routine. */
export async function addEqiToBlueprint(fd: FormData) {
  const u = await participant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  const e = await db.eqiPriority.findFirst({ where: { id, userId: u.id } });
  if (!e || !e.practice) throw new Error("Add a practice first.");
  const detail = `From my feedback: ${e.label}`;
  const exists = await db.commitment.findFirst({ where: { userId: u.id, active: true, title: e.practice, detail } });
  if (!exists) await db.commitment.create({ data: { userId: u.id, area: "ROUTINES", title: e.practice, detail, cadence: "DAILY" } });
  // Land on the routines area, opened, so the new routine is in view.
  redirect("/road?open=ROUTINES#area-ROUTINES");
}

/** One step to share an EQ-i priority: approves the item and turns on EQ-i sharing for the assigned coach. */
export async function shareEqi(fd: FormData) {
  const u = await participant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  const coaches = await db.coachAssignment.findMany({ where: { participantId: u.id, active: true } });
  if (!coaches.length) throw new Error("No coach is assigned to you yet.");
  const n = await db.eqiPriority.updateMany({ where: { id, userId: u.id }, data: { participantApproved: true } });
  if (!n.count) throw new Error("Not found");
  for (const c of coaches) {
    await db.shareGrant.upsert({
      where: { ownerId_granteeId_scope: { ownerId: u.id, granteeId: c.coachId, scope: "EQI" } },
      create: { ownerId: u.id, granteeId: c.coachId, scope: "EQI" },
      update: {},
    });
  }
  revalidatePath("/feedback", "layout");
  revalidatePath("/sharing");
}

export async function approveEqiInterpretation(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), approved: bool }), fd);
  await db.eqiPriority.updateMany({ where: { id: d.id, userId: u.id }, data: { participantApproved: d.approved } });
  revalidatePath("/feedback", "layout");
}

export async function deleteEqi(fd: FormData) {
  const u = await anyParticipant();
  const { id } = parse(z.object({ id: z.string() }), fd);
  await db.eqiPriority.deleteMany({ where: { id, userId: u.id } });
  revalidatePath("/feedback", "layout");
}

// ---------- Coach-assigned exercises and session prep (participant side) ----------

export async function respondExercise(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), status: z.enum(["DONE", "PARTIAL", "NOT_YET"]), response: text(6000), responseShared: bool }), fd);
  await db.assignedExercise.updateMany({ where: { id: d.id, participantId: u.id }, data: { status: d.status, response: d.response, responseShared: d.responseShared } });
  revalidatePath("/coaching");
}

/** The client marks the commitments from a session done, or takes the mark back. The "You agreed" card leaves Today once marked. */
export async function setCommitmentsDone(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), done: z.enum(["1", "0"]) }), fd);
  await db.coachingSession.updateMany({ where: { id: d.id, participantId: u.id }, data: { commitmentsDoneAt: d.done === "1" ? new Date() : null } });
  revalidatePath("/dashboard");
  revalidatePath("/coaching");
}

export async function saveSessionPrep(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), participantPrep: text(4000) }), fd);
  await db.coachingSession.updateMany({ where: { id: d.id, participantId: u.id }, data: { participantPrep: d.participantPrep } });
  revalidatePath("/coaching");
}

// ---------- Seasons ----------

/** Closes the season with the client's review and choice. Their cycles and scores are kept. */
export async function completeSeason(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ id: z.string(), review: text(6000).optional().default(""), decision: z.enum(Object.keys(SEASON_DECISIONS) as [keyof typeof SEASON_DECISIONS, ...(keyof typeof SEASON_DECISIONS)[]]) }), fd);
  const n = await db.season.updateMany({ where: { id: d.id, userId: u.id }, data: { review: d.review, decision: d.decision, status: "COMPLETED", completedAt: new Date() } });
  if (!n.count) throw new Error("Not found");
  // Any cycle still open in the season ends with it.
  await db.developmentCycle.updateMany({ where: { seasonId: d.id, userId: u.id, status: "ACTIVE" }, data: { status: "STOPPED" } });
  revalidatePath("/", "layout");
  redirect(d.decision === "NEW_SEASON" ? "/cycle/new?season=new" : "/dashboard");
}

// ---------- Start over ----------

export type StartOverState = { error?: string } | undefined;

/**
 * The client erases their own development records and begins again from the pathway choice.
 * Kept: the login, settings, coach assignments and sharing choices, and records that belong to
 * the coach or the program (sessions, assigned exercises, cohort attendance, the audit log).
 * Only the client can do this, and only to their own account.
 */
export async function startOver(_prev: StartOverState, fd: FormData): Promise<StartOverState> {
  const u = await anyParticipant();
  if (String(fd.get("confirm") ?? "").trim().toLowerCase() !== "start over") return { error: 'Type "start over" to confirm.' };
  const userId = u.id;
  await db.$transaction([
    db.dailyCheckIn.deleteMany({ where: { userId } }),
    db.developmentCycle.deleteMany({ where: { userId } }),
    db.season.deleteMany({ where: { userId } }),
    db.weeklyReflection.deleteMany({ where: { userId } }),
    db.chapterPath.deleteMany({ where: { userId } }),
    db.journalEntry.deleteMany({ where: { userId } }),
    db.toneEntry.deleteMany({ where: { userId } }),
    db.toneLine.deleteMany({ where: { userId } }),
    db.coachBrief.deleteMany({ where: { participantId: userId } }),
    db.coachDraft.deleteMany({ where: { participantId: userId } }),
    db.routineLog.deleteMany({ where: { userId } }),
    db.fast.deleteMany({ where: { userId } }),
    db.commitment.deleteMany({ where: { userId } }),
    db.relationship.deleteMany({ where: { ownerId: userId } }),
    db.developmentGoal.deleteMany({ where: { userId } }),
    db.assessment.deleteMany({ where: { userId } }),
    db.distanceRun.deleteMany({ where: { userId } }), // Where I am checks go too: they were measured against the old five FORGE statements
    db.eqiPriority.deleteMany({ where: { userId } }),
    db.feedback.deleteMany({ where: { userId } }),
    db.identityHistory.deleteMany({ where: { userId } }),
    db.identityProfile.deleteMany({ where: { userId } }),
    db.aiConversation.deleteMany({ where: { userId } }),
    db.profile.update({
      where: { userId },
      data: { pathway: "PERSONAL", destination: "", lineO: "", why: "", lineG: "", lineE: "", forgeStatement: "", priorityPillar: null, eqiEnabled: false, onboardedAt: null },
    }),
    db.auditEvent.create({ data: { actorId: userId, action: "participant.start_over", targetUserId: userId } }),
  ]);
  revalidatePath("/", "layout");
  redirect("/onboarding");
}

/**
 * Opens an edition with an access code. Five wrong codes in 15 minutes and the box waits, so codes can't be guessed.
 * The code is checked and used up in one step, so two people can't both take the last place on a code.
 */
export async function redeemAccessCode(fd: FormData) {
  const u = await requireUser("PARTICIPANT");
  const { normalizeCode, codeProblem } = await import("@/lib/edition");
  const raw = String(fd.get("code") ?? "").slice(0, 64);
  const back = fd.get("back") === "settings" ? "/settings" : "/onboarding";
  const code = normalizeCode(raw);
  const key = `code:${u.id}`;
  const since = new Date(Date.now() - 15 * 60 * 1000);
  if ((await db.loginAttempt.count({ where: { email: key, ok: false, at: { gte: since } } })) >= 5) redirect(`${back}?code=wait#renewal`);
  const row = code ? await db.accessCode.findUnique({ where: { code } }) : null;
  const { RENEWAL_OPEN } = await import("@/lib/edition");
  // While The Road to Renewal is hidden, its codes don't open it.
  const problem = row && row.edition === "RENEWAL" && !RENEWAL_OPEN ? "off" : codeProblem(row);
  if (problem || !row) {
    await db.loginAttempt.create({ data: { email: key, ok: false } });
    redirect(`${back}?code=${problem ?? "unknown"}#renewal`);
  }
  const taken = await db.accessCode.updateMany({
    where: { id: row.id, active: true, ...(row.maxUses != null ? { uses: { lt: row.maxUses } } : {}) },
    data: { uses: { increment: 1 } },
  });
  if (!taken.count) redirect(`${back}?code=full#renewal`);
  await db.user.update({ where: { id: u.id }, data: { edition: row.edition } });
  await db.loginAttempt.deleteMany({ where: { email: key } });
  await audit(u, "edition.redeem", u.id, `${row.edition} ${row.shown || row.code}`);
  revalidatePath("/", "layout");
  redirect(back === "/settings" ? "/settings?code=ok#renewal" : "/onboarding?code=ok#renewal");
}

/**
 * Chooses the book the app is built on: Both Hands on the Wheel or The Road to Renewal. No code needed.
 * Switching later keeps everything the person wrote; only the book's text and look change.
 */
export async function chooseBook(fd: FormData) {
  const u = await requireUser("PARTICIPANT");
  const { book, back } = parse(z.object({ book: z.enum(["BOTH_HANDS", "RENEWAL"]), back: z.enum(["onboarding", "settings"]).default("onboarding") }), fd);
  // While The Road to Renewal is hidden, nobody can move into it. Moving out of it still works.
  const { RENEWAL_OPEN } = await import("@/lib/edition");
  if (book === "RENEWAL" && !RENEWAL_OPEN && u.edition !== "RENEWAL") redirect(back === "settings" ? "/settings" : "/onboarding");
  if (u.edition !== book) {
    await db.user.update({ where: { id: u.id }, data: { edition: book } });
    await audit(u, "edition.choose", u.id, book);
  }
  revalidatePath("/", "layout");
  redirect(back === "settings" ? "/settings?book=1#book" : `/onboarding?book=${book === "RENEWAL" ? "renewal" : "both"}`);
}

export type DeleteAccountState = { error?: string } | undefined;

/**
 * Delete my account: the client deletes their own account and everything in it, for good.
 * They type their email address to confirm. The demo accounts can't be deleted.
 * Everything that belongs to the account goes with it (the same cascade an administrator's delete uses).
 * The audit log goes too, since its entries belong to the account, so the deletion is written to the server log by email.
 */
export async function deleteMyAccount(_prev: DeleteAccountState, fd: FormData): Promise<DeleteAccountState> {
  const u = await anyParticipant();
  const { DELETE_ACCOUNT } = await import("@/content/legal");
  if (u.isDemo) return { error: DELETE_ACCOUNT.demo };
  if (String(fd.get("confirm") ?? "").trim().toLowerCase() !== u.email.toLowerCase()) return { error: DELETE_ACCOUNT.mismatch };
  const { destroySession } = await import("@/lib/auth");
  await destroySession();
  await db.session.deleteMany({ where: { userId: u.id } });
  await db.user.delete({ where: { id: u.id } });
  console.info(`participant.delete_own_account ${u.email}`);
  redirect("/login?deleted=1");
}
