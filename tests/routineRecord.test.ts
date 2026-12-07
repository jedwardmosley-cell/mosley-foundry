/** The week's record: what was said on the day, by day. No guessing and no totals. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { routineWeek, checkInWeek, mondayOfYmd, weekDates } from "../src/lib/routineRecord";

const MON = "2026-11-30"; // a Monday
const routine = (over: Partial<Parameters<typeof routineWeek>[0][number]> = {}) => ({ id: "r1", title: "Read and write", cadence: "DAILY", when: "", days: "", time: "06:15", createdAt: new Date("2026-11-01T12:00:00Z"), ...over });
const log = (date: string, did: boolean, commitmentId = "r1") => ({ commitmentId, date, did });

test("the week starts on Monday and has seven days", () => {
  assert.equal(mondayOfYmd("2026-12-06"), MON, "Sunday belongs to the week that started on Monday");
  assert.equal(mondayOfYmd(MON), MON);
  assert.deepEqual(weekDates(MON), ["2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05", "2026-12-06"]);
});

test("a routine's week reads as did, didn't and no answer, by day", () => {
  const [r] = routineWeek([routine()], [log("2026-11-30", true), log("2026-12-01", true), log("2026-12-02", false)], MON, "2026-12-04");
  assert.equal(r.line, "Did it Mon, Tue. Didn't Wed. No answer Thu.");
});

test("today has no line until it is answered, and later days never show", () => {
  const [open] = routineWeek([routine()], [log("2026-11-30", true)], MON, "2026-12-01");
  assert.equal(open.line, "Did it Mon.", "today is still open, so it is left out");
  assert.deepEqual(routineWeek([routine()], [], MON, MON), [], "nothing to say yet: the routine is left out");
  const [said] = routineWeek([routine()], [log("2026-11-30", true), log("2026-12-01", false)], MON, "2026-12-01");
  assert.equal(said.line, "Did it Mon. Didn't Tue.");
});

test("only the routine's own days count, and days before it was added are left out", () => {
  const [weekly] = routineWeek([routine({ cadence: "WEEKLY", days: "1,4" })], [log("2026-11-30", true)], MON, "2026-12-06");
  assert.equal(weekly.line, "Did it Mon. No answer Thu.");
  const [fresh] = routineWeek([routine({ createdAt: new Date("2026-12-03T12:00:00Z") })], [], MON, "2026-12-05");
  assert.equal(fresh.line, "No answer Thu, Fri.");
});

test("an answer for another routine never crosses over, and monthly routines have no daily record", () => {
  const rows = routineWeek([routine(), routine({ id: "r2", title: "Quarterly check", cadence: "QUARTERLY" })], [log("2026-11-30", true, "other")], MON, "2026-12-01");
  assert.equal(rows.length, 1);
  assert.equal(rows[0].line, "No answer Mon.");
});

test("the record carries words and days only: no counts, no percent", () => {
  const [r] = routineWeek([routine()], weekDates(MON).map((d) => log(d, true)), MON, "2026-12-06");
  assert.equal(r.line, "Did it Mon, Tue, Wed, Thu, Fri, Sat, Sun.");
  assert.ok(!/\d|%/.test(r.line));
});

test("the daily check-in reads the same way and starts with the 30 days", () => {
  const rows = [{ date: "2026-12-01", status: "DONE" }, { date: "2026-12-02", status: "PARTIAL" }, { date: "2026-12-03", status: "NOT_YET" }];
  assert.equal(checkInWeek(rows, MON, "2026-12-05"), "Done Tue. Partial Wed. Not yet Thu. No answer Mon, Fri.");
  assert.equal(checkInWeek(rows, MON, "2026-12-05", "2026-12-01"), "Done Tue. Partial Wed. Not yet Thu. No answer Fri.");
  assert.equal(checkInWeek([], MON, MON), "", "nothing to say on the first morning");
});

test("the workbook's middle-answer note speaks in the app's words, never a number", async () => {
  const { threeNoteForApp } = await import("../src/content/threeNote");
  const out = threeNoteForApp("A score of 3 is not failure. It is where the work begins.");
  assert.equal(out, 'An answer of "Sometimes" is not failure. It is where the work begins.');
  assert.equal(threeNoteForApp("Nothing to change."), "Nothing to change.");
});
