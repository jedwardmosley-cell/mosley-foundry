import "server-only";
import { db } from "./db";
import { ymd } from "./dates";
import { routineWeek, mondayOfYmd } from "./routineRecord";
import { fastWeek, isFinished } from "./fastRecord";
import { STOPPING_COMMON } from "@/content/stopping";
import type { CurrentUser } from "./auth";
import { canCoach } from "./roles";

/**
 * Authorization rules. Every read of another person's data goes through this file.
 *
 *  1. A participant owns their records. Only they can read or change them.
 *  2. A coach assignment grants NOTHING by itself except the participant's name.
 *     The participant grants scopes to that coach (ShareGrant).
 *  3. Free-text reflections need BOTH the REFLECTIONS scope AND the individual entry marked shared.
 *  4. Journal entries and AI conversations have no sharing path at all.
 *  5. Admins and sponsors see aggregate program data and attendance, never development records.
 *     An admin who also coaches gets coach access only: assigned participants, granted scopes.
 */
export const SHARE_SCOPES = {
  GOALS: "Goals, my five FORGE statements and My statement",
  ASSESSMENT: "Where I am",
  PRACTICE: "Practice completion (Done / Partial / Not yet) and cycle progress",
  REFLECTIONS: "Reflections I mark as shared",
  BLUEPRINT: "My system: my routines, commitments and people areas (Discipline by Design)",
  NETWORK: "Accountability relationships (names, roles, check-in cadence)",
  EQI: "What I'm working on from my feedback, each one I share",
  IDENTITY: "Who I am: my statement, my kind of change and my defining behavior",
  FEEDBACK: "My feedback: the 360 and EQ-i summaries I choose to share, one at a time",
  PLAN: "My 30-day plan: the moment, the feeling, what I usually do, what I'll do instead, and what makes it hard",
  FASTING: STOPPING_COMMON.share,
  CHAPTERS: "Chapter by chapter: the chapter I'm on and how each Road Test went",
} as const;
export type ShareScope = keyof typeof SHARE_SCOPES;

export class ForbiddenError extends Error {
  constructor(msg = "Not permitted") {
    super(msg);
  }
}

/**
 * What a client sees from a coach: sessions and assigned exercises from the coaches they have now.
 * A coach who is no longer theirs can't open or clear those records, so the client doesn't see them either.
 * Nothing is deleted: if the coach comes back, so do the records.
 */
export function fromMyCoaches(participantId: string) {
  return { participantId, coach: { coachOf: { some: { participantId, active: true } } } };
}

export async function isActiveCoachOf(coachId: string, participantId: string) {
  const a = await db.coachAssignment.findUnique({
    where: { coachId_participantId: { coachId, participantId } },
  });
  return !!a?.active;
}

/** Scopes the participant has granted to this viewer. Empty set when not an active coach. */
export async function grantedScopes(viewer: CurrentUser, participantId: string): Promise<Set<ShareScope>> {
  if (viewer.id === participantId) return new Set(Object.keys(SHARE_SCOPES) as ShareScope[]);
  if (!canCoach(viewer)) return new Set();
  if (!(await isActiveCoachOf(viewer.id, participantId))) return new Set();
  const grants = await db.shareGrant.findMany({ where: { ownerId: participantId, granteeId: viewer.id } });
  return new Set(grants.map((g) => g.scope as ShareScope));
}

export async function audit(actor: CurrentUser, action: string, targetUserId?: string, detail = "") {
  await db.auditEvent.create({ data: { actorId: actor.id, action, targetUserId, detail } });
}

/**
 * The only function that returns a participant's development data to someone else.
 * Each field is loaded only if its scope is granted, so unshared data never leaves the database query.
 */
export async function getCoachView(coach: CurrentUser, participantId: string) {
  if (!canCoach(coach) || !(await isActiveCoachOf(coach.id, participantId))) {
    throw new ForbiddenError("You are not this participant's coach.");
  }
  const scopes = await grantedScopes(coach, participantId);
  const has = (s: ShareScope) => scopes.has(s);
  const participant = await db.user.findUniqueOrThrow({
    where: { id: participantId },
    select: { id: true, name: true, isDemo: true, edition: true },
  });

  const [profile, goals, assessment, cycle, checkIns, weekly, commitments, relationships, eqi] = await Promise.all([
    has("GOALS")
      ? db.profile.findUnique({ where: { userId: participantId }, select: { pathway: true, destination: true, lineO: true, why: true, lineG: true, lineE: true, forgeStatement: true, priorityPillar: true } })
      : null,
    has("GOALS") ? db.developmentGoal.findMany({ where: { userId: participantId, status: "ACTIVE" } }) : [],
    has("ASSESSMENT")
      ? db.assessment.findFirst({ where: { userId: participantId, isSecondOpinion: false }, orderBy: { completedAt: "desc" },
          select: { instrument: true, f: true, o: true, r: true, g: true, e: true, revisedF: true, revisedO: true, revisedR: true, revisedG: true, revisedE: true, completedAt: true } })
      : null,
    has("PRACTICE")
      ? db.developmentCycle.findFirst({ where: { userId: participantId }, orderBy: { startDate: "desc" },
          select: { id: true, template: true, pillar: true, title: true, kind: true, focus: true, startDate: true, status: true, weekStatus: true, decision: true, completedAt: true, seasonMonth: true } })
      : null,
    has("PRACTICE") || has("REFLECTIONS") || has("IDENTITY")
      ? db.dailyCheckIn.findMany({ where: { userId: participantId }, orderBy: { date: "desc" }, take: 30,
          select: { date: true, status: true, shared: true, reflection: true, note: true, tags: true, identityActed: true } })
      : [],
    has("REFLECTIONS")
      ? db.weeklyReflection.findMany({ where: { userId: participantId, shared: true }, orderBy: { weekOf: "desc" }, take: 6 })
      : [],
    has("BLUEPRINT") ? db.commitment.findMany({ where: { userId: participantId, active: true } }) : [],
    has("NETWORK")
      ? db.relationship.findMany({ where: { ownerId: participantId, active: true },
          select: { id: true, name: true, role: true, cadenceDays: true, nextCheckIn: true, checkIns: { orderBy: { occurredOn: "desc" }, take: 1, select: { occurredOn: true, happened: true } } } })
      : [],
    has("EQI") ? db.eqiPriority.findMany({ where: { userId: participantId, participantApproved: true } }) : [],
  ]);

  // Identity shift: statement, level and behavior need the IDENTITY scope.
  // The performance identity needs that scope AND the participant's own "share my performance identity" choice.
  const idRow = has("IDENTITY") ? await db.identityProfile.findUnique({ where: { userId: participantId } }) : null;
  const identity = idRow
    ? {
        level: idRow.level, role: idRow.role, becoming: idRow.becoming, situation: idRow.situation, behavior: idRow.behavior,
        persona: idRow.sharePersona && idRow.level === "REINVENT"
          ? { name: idRow.personaName, qualities: idRow.personaQualities, standards: idRow.personaStandards, situations: idRow.personaSituations, cue: idRow.personaCue, behaviors: idRow.personaBehaviors }
          : null,
      }
    : null;

  // Rule 3: strip reflection text unless REFLECTIONS granted and the entry is marked shared.
  const practice = checkIns.map((c) => ({
    date: c.date,
    status: has("PRACTICE") ? c.status : null,
    tags: has("PRACTICE") ? (JSON.parse(c.tags || "[]") as string[]) : [],
    identityActed: has("IDENTITY") ? c.identityActed : "", // the one-tap answer only; the written note stays private
    reflection: has("REFLECTIONS") && c.shared ? c.reflection : null,
    note: has("REFLECTIONS") && c.shared ? c.note : null,
  }));

  // My feedback: entries the client shared one at a time, and only with the FEEDBACK scope. Never the file bytes here.
  const feedback = has("FEEDBACK")
    ? await db.feedback.findMany({ where: { userId: participantId, shareCoach: true }, orderBy: { createdAt: "desc" },
        select: { id: true, source: true, title: true, takenOn: true, summary: true, pillars: true, fileName: true } })
    : [];

  // The 30-day plan and the week 1 answers are private until the client shares PLAN.
  const plan = has("PLAN")
    ? await db.developmentCycle.findFirst({ where: { userId: participantId }, orderBy: { startDate: "desc" },
        select: { plan: true, situation: true, feeling: true, oldResponse: true, newResponse: true, gap: true, weekAnswers: true } })
    : null;

  // The routine record follows My system: shared with the routines, or not at all.
  const monday = mondayOfYmd(ymd());
  const routineLogs = has("BLUEPRINT") && commitments.length
    ? await db.routineLog.findMany({ where: { userId: participantId, date: { gte: monday } }, select: { commitmentId: true, date: true, did: true } })
    : [];
  const routineRecord = has("BLUEPRINT") ? routineWeek(commitments, routineLogs, monday, ymd()) : [];
  // What they're stopping is private unless its own share is on. Sharing My system never reveals it.
  const fasts = has("FASTING") ? await db.fast.findMany({ where: { userId: participantId }, orderBy: { createdAt: "asc" }, select: { id: true, title: true, startsOn: true, endsOn: true, endedOn: true } }) : [];
  const fastLogs = fasts.length ? await db.fastLog.findMany({ where: { userId: participantId, date: { gte: monday } }, select: { fastId: true, date: true, kept: true } }) : [];
  const fastRecord = { running: fasts.filter((f) => !isFinished(f, ymd())), week: fastWeek(fasts, fastLogs, monday, ymd()) };

  await audit(coach, "coach.view", participantId, [...scopes].join(","));
  // Chapter by chapter: where they are in the book and their look backs, only with the CHAPTERS scope.
  const chapters = has("CHAPTERS") ? await db.chapterPath.findUnique({ where: { userId: participantId }, select: { status: true, startedOn: true, notes: true } }) : null;

  return { participant, scopes: [...scopes], profile, goals, assessment, cycle, practice, weekly, commitments, routineRecord, fastRecord, relationships, eqi, identity, plan, feedback, chapters };
}

/** Coach-side data the coach created: sessions and assigned exercises. Participant responses honor responseShared. */
export async function getCoachWork(coach: CurrentUser, participantId: string) {
  if (!(await isActiveCoachOf(coach.id, participantId))) throw new ForbiddenError();
  const [sessions, exercises] = await Promise.all([
    db.coachingSession.findMany({ where: { coachId: coach.id, participantId }, orderBy: { scheduledAt: "desc" } }),
    db.assignedExercise.findMany({ where: { coachId: coach.id, participantId }, orderBy: { createdAt: "desc" } }),
  ]);
  return {
    sessions,
    exercises: exercises.map((x) => ({ ...x, response: x.responseShared ? x.response : null })),
  };
}
