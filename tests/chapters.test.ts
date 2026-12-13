/** Chapter by chapter: one chapter a week, in order, never running ahead, opening after the first 30 days. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { chapterState, nextMonday, restartFrom, chaptersDue, bookChapters } from "../src/lib/chapters";
import { CHAPTER_PLAN, CHAPTER_WORDS, CHAPTER_COUNT } from "../src/content/chapters";

const at = (s: string) => new Date(`${s}T12:00:00`);
const notes = (...ns: number[]) => JSON.stringify(Object.fromEntries(ns.map((n) => [String(n), { note: `Tried chapter ${n}`, at: "2026-12-01" }])));

test("chapter 1 opens on its Monday, and nothing before it", () => {
  const before = chapterState({ startedOn: "2026-12-14", notes: "{}" }, at("2026-12-12"));
  assert.equal(before.current, null);
  assert.equal(before.nextOpensOn, "2026-12-14");
  const on = chapterState({ startedOn: "2026-12-14", notes: "{}" }, at("2026-12-14"));
  assert.equal(on.current, 1);
});

test("a chapter looked back on waits for the next week's chapter", () => {
  const s = chapterState({ startedOn: "2026-12-14", notes: notes(1) }, at("2026-12-17"));
  assert.equal(s.current, null);
  assert.equal(s.next, 2);
  assert.equal(s.nextOpensOn, "2026-12-21");
  assert.equal(chapterState({ startedOn: "2026-12-14", notes: notes(1) }, at("2026-12-21")).current, 2);
});

test("a missed week waits: the next chapter never skips ahead", () => {
  const s = chapterState({ startedOn: "2026-12-14", notes: notes(1) }, at("2027-01-11"));
  assert.equal(s.weeksOpen, 5);
  assert.equal(s.current, 2);
});

test("all eight looked back on is the end of the path", () => {
  const s = chapterState({ startedOn: "2026-10-05", notes: notes(1, 2, 3, 4, 5, 6, 7, 8) }, at("2026-12-14"));
  assert.ok(s.allDone);
  assert.equal(s.current, null);
});

test("it starts on a Monday, and picking up again opens the next chapter on the next Monday", () => {
  assert.equal(nextMonday(at("2026-12-14")), "2026-12-14");
  assert.equal(nextMonday(at("2026-12-16")), "2026-12-21");
  const start = restartFrom(4, at("2026-12-16"));
  const s = chapterState({ startedOn: start, notes: notes(1, 2, 3) }, at("2026-12-21"));
  assert.equal(s.current, 4);
  assert.equal(chapterState({ startedOn: start, notes: notes(1, 2, 3) }, at("2026-12-20")).current, null);
});

test("it is offered once the first 30 days are behind them", () => {
  assert.equal(chaptersDue([{ startDate: at("2026-12-01"), status: "ACTIVE" }], at("2026-12-20")), false);
  assert.equal(chaptersDue([{ startDate: at("2026-11-01"), status: "ACTIVE" }], at("2026-12-20")), true);
  assert.equal(chaptersDue([{ startDate: at("2026-12-10"), status: "COMPLETED" }], at("2026-12-20")), true);
});

test("it needs all eight chapters of the book", () => {
  const ch = (n: number) => ({ number: n, roadTest: ["Try it"] });
  assert.equal(bookChapters([1, 2, 3, 4, 5, 6, 7].map(ch)).length, 0);
  assert.deepEqual(bookChapters([10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map(ch)).map((c) => c.number), [1, 2, 3, 4, 5, 6, 7, 8]);
});

test("the plan covers the eight chapters in the book's order, and the words follow the house style", () => {
  assert.deepEqual(CHAPTER_PLAN.map((c) => c.n), Array.from({ length: CHAPTER_COUNT }, (_, i) => i + 1));
  assert.equal(CHAPTER_PLAN.find((c) => c.title === "Vehicle Type")?.home, null, "a chapter with no home in the app gets none");
  const words = [...Object.values(CHAPTER_WORDS).map((w) => (typeof w === "function" ? (w as (...a: unknown[]) => string)(3, "Monday") : w)), ...CHAPTER_PLAN.map((c) => c.theme)];
  for (const t of words) {
    assert.ok(!/[—–]/.test(t), "no dashes");
    assert.ok(!/\b(steady|drift|rhythm|navigate|resonate|holds?|held|actually|honestly|genuinely|nobody|everybody|streak|points|badge|score)\b/i.test(t), `style: ${t}`);
  }
});

test("a checkout unlocks the chapters only when paid, and only for the person who opened it", async () => {
  const { paidSession } = await import("../src/lib/chapterPay");
  const s = { id: "cs_1", payment_status: "paid", client_reference_id: "u1", amount_total: 1299, metadata: { what: "chapters" } };
  assert.deepEqual(paidSession(s, "u1"), { amount: 1299 });
  assert.equal(paidSession({ ...s, payment_status: "unpaid" }, "u1"), null, "not paid yet");
  assert.equal(paidSession(s, "u2"), null, "someone else's checkout");
  assert.equal(paidSession({ ...s, metadata: { what: "other" } }, "u1"), null, "a different purchase");
});

test("the price is $12.99, once, and the words say so", async () => {
  const { CHAPTER_PRICE, CHAPTER_WORDS } = await import("../src/content/chapters");
  assert.equal(CHAPTER_PRICE.cents, 1299);
  assert.ok(CHAPTER_WORDS.unlock.includes(CHAPTER_PRICE.label) && CHAPTER_WORDS.unlockLine.includes(CHAPTER_PRICE.label));
  assert.match(CHAPTER_WORDS.unlockLine, /once/);
});
