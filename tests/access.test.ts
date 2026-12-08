/**
 * Authorization tests against the seeded demo database.
 * Run after `npm run db:seed`. Uses the same functions every page uses.
 */
import { test, before } from "node:test";
import assert from "node:assert/strict";
import { PrismaClient } from "@prisma/client";
import { getCoachView, grantedScopes, ForbiddenError, fromMyCoaches } from "../src/lib/access";
import { cohortReport, MIN_GROUP } from "../src/lib/reports";
import type { CurrentUser } from "../src/lib/auth";

const db = new PrismaClient();
let coach: CurrentUser, admin: CurrentUser, dana: CurrentUser, desmond: CurrentUser, priya: CurrentUser, lena: CurrentUser;
const asUser = (u: { id: string; email: string; name: string; role: string; orgId: string | null; isDemo: boolean }) => u as CurrentUser;

before(async () => {
  const get = async (e: string) => asUser(await db.user.findUniqueOrThrow({ where: { email: e } }));
  [coach, admin, dana, desmond, priya, lena] = await Promise.all(["coach", "admin", "dana", "desmond", "priya", "lena"].map((n) => get(`${n}@demo.bothhands.app`)));
});

test("coach sees only the scopes the participant granted", async () => {
  const v = await getCoachView(coach, dana.id);
  assert.deepEqual(new Set(v.scopes), new Set(["GOALS", "PRACTICE", "REFLECTIONS", "NETWORK", "EQI"]));
  assert.equal(v.assessment, null, "Dana did not share FORGE scores");
  assert.ok(v.profile?.forgeStatement, "goals scope includes FORGE statement");
});

test("reflection text needs the scope AND the entry marked shared", async () => {
  const v = await getCoachView(coach, dana.id);
  const withText = v.practice.filter((p) => p.reflection);
  assert.equal(withText.length, 1);
  assert.match(withText[0].reflection!, /five seconds/);
  const all = JSON.stringify(v);
  assert.ok(!all.includes("Private note: I was exhausted"), "unshared reflection must not leak");
});

test("practice tags are shown when practice is shared", async () => {
  const v = await getCoachView(coach, dana.id);
  assert.ok(v.practice.some((p) => p.tags.includes("In a meeting")));
});

test("journal is unreachable through the coach view", async () => {
  const v = JSON.stringify(await getCoachView(coach, dana.id));
  assert.ok(!v.includes("PRIVATE DEMO JOURNAL"));
});

test("assigned participant who shared nothing exposes nothing but a name", async () => {
  const v = await getCoachView(coach, desmond.id);
  assert.equal(v.scopes.length, 0);
  assert.equal(v.profile, null);
  assert.equal(v.assessment, null);
  assert.deepEqual(v.practice, []);
  assert.deepEqual(v.goals, []);
});

test("coach cannot open a participant who is not assigned", async () => {
  await assert.rejects(() => getCoachView(coach, lena.id), ForbiddenError);
});

test("admins and other participants get no scopes", async () => {
  assert.equal((await grantedScopes(admin, dana.id)).size, 0);
  assert.equal((await grantedScopes(priya, dana.id)).size, 0);
  await assert.rejects(() => getCoachView(admin, dana.id), ForbiddenError);
});

test("revoking a grant takes effect immediately", async () => {
  await db.shareGrant.deleteMany({ where: { ownerId: dana.id, granteeId: coach.id, scope: "PRACTICE" } });
  try {
    const v = await getCoachView(coach, dana.id);
    assert.ok(v.practice.every((p) => p.status === null));
    assert.ok(v.practice.every((p) => p.tags.length === 0), "tags hidden without PRACTICE");
    assert.equal(v.cycle, null);
  } finally {
    await db.shareGrant.create({ data: { ownerId: dana.id, granteeId: coach.id, scope: "PRACTICE" } });
  }
});

test("EQ-i items are visible only when approved", async () => {
  const item = await db.eqiPriority.findFirstOrThrow({ where: { userId: dana.id } });
  await db.eqiPriority.update({ where: { id: item.id }, data: { participantApproved: false } });
  try {
    assert.equal((await getCoachView(coach, dana.id)).eqi.length, 0);
  } finally {
    await db.eqiPriority.update({ where: { id: item.id }, data: { participantApproved: true } });
  }
});

test("EQ-i items never reach an assigned coach without the EQI scope", async () => {
  const item = await db.eqiPriority.create({ data: { userId: desmond.id, label: "E2E private EQ-i item", participantApproved: true } });
  try {
    const v = await getCoachView(coach, desmond.id);
    assert.equal(v.eqi.length, 0);
    assert.ok(!JSON.stringify(v).includes("E2E private EQ-i item"));
  } finally {
    await db.eqiPriority.delete({ where: { id: item.id } });
  }
});

test("an admin who also coaches gets coach access only: assigned people, granted scopes", async () => {
  const both = { ...admin, alsoCoach: true } as CurrentUser;
  await assert.rejects(() => getCoachView(both, dana.id), ForbiddenError, "not assigned, so no access");
  assert.equal((await grantedScopes(both, dana.id)).size, 0);
  const a = await db.coachAssignment.create({ data: { coachId: admin.id, participantId: dana.id } });
  try {
    const v = await getCoachView(both, dana.id);
    assert.equal(v.scopes.length, 0, "assigned, but Dana shared nothing with this coach");
    assert.equal(v.profile, null);
    assert.ok(!JSON.stringify(v).includes("PRIVATE DEMO JOURNAL"));
    await assert.rejects(() => getCoachView(admin, dana.id), ForbiddenError, "coaching switched off means no access");
  } finally {
    await db.coachAssignment.delete({ where: { id: a.id } });
  }
});

test("identity statements and performance identities never appear in the coach view", async () => {
  const saved = await db.identityProfile.findUnique({ where: { userId: dana.id } });
  await db.identityProfile.deleteMany({ where: { userId: dana.id } });
  await db.identityProfile.create({ data: { userId: dana.id, level: "REINVENT", becoming: "IDENTITY-SECRET-STATEMENT", behavior: "IDENTITY-SECRET-BEHAVIOR", personaName: "IDENTITY-SECRET-PERSONA", personaCue: "IDENTITY-SECRET-CUE" } });
  try {
    const today = await db.dailyCheckIn.findFirstOrThrow({ where: { userId: dana.id, shared: true } });
    await db.dailyCheckIn.update({ where: { id: today.id }, data: { identityActed: "YES", identityNote: "IDENTITY-SECRET-NOTE" } });
    const v = JSON.stringify(await getCoachView(coach, dana.id));
    assert.ok(!v.includes("IDENTITY-SECRET"), "not even on a check-in the client shared");
    await db.dailyCheckIn.update({ where: { id: today.id }, data: { identityActed: "", identityNote: "" } });
    const r = JSON.stringify(await cohortReport((await db.cohort.findFirstOrThrow({ where: { isDemo: true } })).id));
    assert.ok(!r.includes("IDENTITY-SECRET"));
  } finally {
    await db.identityProfile.delete({ where: { userId: dana.id } });
    if (saved) await db.identityProfile.create({ data: saved });
  }
});

test("aggregate report thresholds small groups", async () => {
  const c = await db.cohort.findFirstOrThrow({ where: { isDemo: true } });
  const r = await cohortReport(c.id);
  assert.ok(r.n >= MIN_GROUP);
  assert.equal(typeof r.completedPct, "number");
  assert.ok(!JSON.stringify(r.bySegment).includes("reflection"));
});

test("coach views are audited", async () => {
  const before = await db.auditEvent.count({ where: { actorId: coach.id, targetUserId: dana.id } });
  await getCoachView(coach, dana.id);
  assert.equal(await db.auditEvent.count({ where: { actorId: coach.id, targetUserId: dana.id } }), before + 1);
});

test("a client sees sessions and exercises only from the coaches they have now", async () => {
  const mine = async () => ({
    sessions: await db.coachingSession.count({ where: fromMyCoaches(dana.id) }),
    exercises: await db.assignedExercise.count({ where: fromMyCoaches(dana.id) }),
  });
  const start = await mine();
  assert.ok(start.sessions > 0 && start.exercises > 0, "the seed gives Dana a session and an exercise");
  const link = { coachId_participantId: { coachId: coach.id, participantId: dana.id } };
  try {
    await db.coachAssignment.update({ where: link, data: { active: false } });
    assert.deepEqual(await mine(), { sessions: 0, exercises: 0 }, "a former coach's records don't show");
  } finally {
    await db.coachAssignment.update({ where: link, data: { active: true } });
  }
  assert.deepEqual(await mine(), start, "nothing was deleted: they come back with the coach");
});

test("what a client is stopping stays private: sharing My system never reveals it, only its own share does", async () => {
  const f = await db.fast.create({ data: { userId: dana.id, title: "E2E-PRIVATE-FAST", startsOn: "2026-01-01" } });
  try {
    const blueprint = await db.shareGrant.findFirst({ where: { ownerId: dana.id, granteeId: coach.id, scope: "BLUEPRINT" } });
    if (!blueprint) await db.shareGrant.create({ data: { ownerId: dana.id, granteeId: coach.id, scope: "BLUEPRINT" } });
    const shared = await getCoachView(coach, dana.id);
    assert.ok(!JSON.stringify(shared).includes("E2E-PRIVATE-FAST"), "My system shared, the fast still hidden");
    await db.shareGrant.create({ data: { ownerId: dana.id, granteeId: coach.id, scope: "FASTING" } });
    const v = await getCoachView(coach, dana.id);
    assert.ok(v.fastRecord.running.some((x) => x.title === "E2E-PRIVATE-FAST"), "its own share on: the coach sees it");
    if (!blueprint) await db.shareGrant.deleteMany({ where: { ownerId: dana.id, granteeId: coach.id, scope: "BLUEPRINT" } });
  } finally {
    await db.shareGrant.deleteMany({ where: { ownerId: dana.id, granteeId: coach.id, scope: "FASTING" } });
    await db.fast.delete({ where: { id: f.id } });
  }
});
