/** What I'm stopping: which are running, and the week in words. No counts, no days in a row. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { fastWeek, isRunning, isFinished, lastDay } from "../src/lib/fastRecord";
import { stoppingWords } from "../src/content/stopping";

const MON = "2026-11-30";
const fast = (over = {}) => ({ id: "f1", title: "Sugar", startsOn: "2026-11-25", endsOn: "", endedOn: "", ...over });
const log = (date: string, kept: boolean, fastId = "f1") => ({ fastId, date, kept });

test("a fast runs from its start to its end date, or until it is ended early", () => {
  const f = fast({ endsOn: "2026-12-10" });
  assert.ok(isRunning(f, "2026-12-01") && isRunning(f, "2026-12-10") && !isRunning(f, "2026-12-11") && !isRunning(f, "2026-11-24"));
  assert.ok(!isFinished(f, "2026-12-10") && isFinished(f, "2026-12-11"));
  const ended = fast({ endsOn: "2026-12-31", endedOn: "2026-12-03" });
  assert.equal(lastDay(ended), "2026-12-03", "ending early wins over the end date");
  assert.ok(isFinished(ended, "2026-12-01"), "ended is finished at once");
  assert.ok(!isFinished(fast(), "2027-06-01"), "no end date: it keeps going");
});

test("the week reads as kept it, slipped and no answer, by day", () => {
  const [r] = fastWeek([fast()], [log(MON, true), log("2026-12-01", true), log("2026-12-02", false)], MON, "2026-12-04");
  assert.equal(r.line, "Kept it Mon, Tue. Slipped Wed. No answer Thu.");
  assert.ok(!/\d|%/.test(r.line), "words and days, never a count");
});

test("days outside the fast never show, and today shows only once answered", () => {
  const [late] = fastWeek([fast({ startsOn: "2026-12-02" })], [], MON, "2026-12-04");
  assert.equal(late.line, "No answer Wed, Thu.");
  const [ended] = fastWeek([fast({ endedOn: "2026-12-01" })], [log(MON, true)], MON, "2026-12-05");
  assert.equal(ended.line, "Kept it Mon. No answer Tue.");
  assert.deepEqual(fastWeek([fast({ startsOn: MON })], [], MON, MON), [], "nothing to say yet: left out");
});

test("The Fast Lane heads both editions; the plain name under it is stopping, or fasting in Renewal", () => {
  assert.equal(stoppingWords("BOTH_HANDS").name, "The Fast Lane");
  assert.equal(stoppingWords("RENEWAL").name, "The Fast Lane");
  assert.equal(stoppingWords("BOTH_HANDS").sub, "What I'm stopping");
  assert.ok(!/fasting/i.test(Object.values(stoppingWords("BOTH_HANDS")).join(" ")), "Both Hands never says fasting");
  assert.equal(stoppingWords("RENEWAL").sub, "What I'm fasting from");
  assert.equal(stoppingWords(null).sub, "What I'm stopping", "unknown edition: Both Hands");
});
