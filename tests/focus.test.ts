/**
 * My focus: one or two development opportunities, and that's it.
 * The goal is a 5 on every rule. Two focuses share one check-in row a day.
 */
import { buildPlan, shareMessage, aiPrompt } from "../src/content/weekOne";
import { test } from "node:test";
import assert from "node:assert/strict";
import { lowestRule, freeSlot, statusFor, focusTitle, setupStep, MAX_FOCUSES } from "../src/lib/focus";

const a = (f: number, o: number, r: number, g: number, e: number, rev: Partial<Record<"revisedF" | "revisedO" | "revisedR" | "revisedG" | "revisedE", number>> = {}) => ({ f, o, r, g, e, ...rev });

test("focus ideas start from the lowest score; nothing is labeled a weakness", () => {
  assert.equal(lowestRule(a(4, 3, 4, 3, 2)), "E");
  assert.equal(lowestRule(a(4, 2, 4, 3, 2)), "O", "a tie takes the first in FORGE order");
  assert.equal(lowestRule(a(4, 3, 4, 3, 2, { revisedE: 5 })), "O", "revised scores count");
  assert.equal(lowestRule(null), null);
  assert.equal(lowestRule(a(4, 3, 4, 3, 2), ["E"]), "O", "a second focus starts from the lowest rule not already in use");
});

test("one development opportunity at a time", () => {
  assert.equal(MAX_FOCUSES, 1);
  assert.equal(freeSlot([]), 1);
  assert.equal(freeSlot([{ slot: 1 }]), null, "a new one has to replace the one in progress");
  assert.equal(freeSlot([{ slot: 2 }]), null);
  assert.equal(freeSlot([{ slot: 1 }, { slot: 2 }]), null, "people who already had two keep both until one finishes");
});

test("the plan reads the same way for any opportunity, and setup picks up at the first open question", () => {
  const p = { kind: "BUILD", title: "Make time with my kids", plan: "", situation: "Dinner at home four nights a week.", feeling: "", oldResponse: "", newResponse: "I will block four evenings every Sunday night", gap: "Late calls.", ifThen: "Say I'll call tomorrow and go home." };
  assert.equal(buildPlan(p), "By day 30: dinner at home four nights a week. I will block four evenings every Sunday night. What gets in the way: late calls. When that happens, I will say I'll call tomorrow and go home.");
  assert.equal(shareMessage(p), "For the next 30 days I'm working on this: make time with my kids. By day 30: dinner at home four nights a week. I'll block four evenings every Sunday night. Check on me.");
  assert.equal(setupStep({ ...p, ifThen: "" }), 4, "the fourth question is still open");
  assert.equal(setupStep(p), "plan");
  assert.equal(setupStep({ ...p, plan: "x" }), "share");
  // an opportunity started with the earlier five questions finishes with them
  assert.equal(setupStep({ ...p, kind: "RESPOND", feeling: "" }), 2);
});

test("two focuses share a day's check-in row", () => {
  const row = { cycleId: "c1", status: "DONE", cycle2Id: "c2", status2: "PARTIAL" };
  assert.equal(statusFor(row, "c1"), "DONE");
  assert.equal(statusFor(row, "c2"), "PARTIAL");
  assert.equal(statusFor(row, "c3"), "");
  assert.equal(focusTitle({ title: "", focus: "Pause before I answer", plan: "When..." }), "Pause before I answer", "older cycles fall back to their focus");
});

test("the prompt for their own AI tool uses their words and sends them back to the app", () => {
  const t = aiPrompt({ app: "Both Hands on the Wheel", url: "https://example.test", role: "parent", statement: "I am a present father.", lines: ["I am headed home."], title: "Make time with my kids", day30: "Dinner at home four nights.", action: "Block four evenings.", obstacle: "Late calls.", ifThen: "Say I'll call tomorrow.", plan: "" });
  for (const part of ["I am a present father.", "Make time with my kids", "At day 30: Dinner at home four nights.", "did you do it today?", "https://example.test", "Don't rewrite my statement"]) assert.ok(t.includes(part), part);
  assert.ok(!/\u2014/.test(t));
});
