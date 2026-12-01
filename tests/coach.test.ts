import { test } from "node:test";
import assert from "node:assert/strict";
import { parseCoachReply } from "../src/lib/ai";
import { FORGE_LINES, PRACTICE_STARTERS } from "../src/content/forgeLines";
import { EXAMPLE_PEOPLE } from "../src/content/identityExamples";

test("the identity coach's answer is read safely", () => {
  const r = parseCoachReply('Here you go: {"kind":"habit","note":"That is a habit — a good one.","question":"What does it say about you?","suggestion":"I am a person who honors my health."}');
  assert.equal(r?.kind, "habit");
  assert.equal(r?.note, "That is a habit, a good one.");
  assert.equal(r?.suggestion, "I am a person who honors my health.");
  assert.equal(parseCoachReply("no json here"), null);
  assert.equal(parseCoachReply('{"kind":"other","note":"x"}')?.kind, "identity");
});

test("FORGE examples: each starts with the words that fit its rule, no schedules, no tasks, all five letters", () => {
  assert.deepEqual(FORGE_LINES.map((l) => l.prefix), ["I am", "I know I'm on course when", "This matters to me because", "To close the gap, I am learning to", "When it gets hard, I"]);
  for (const p of EXAMPLE_PEOPLE) {
    assert.ok(p.statement.startsWith("I am ") && p.statement.split(/\s+/).length >= 50 && p.statement.split(/\s+/).length <= 140, `${p.who}: a vision paragraph, four to six sentences`);
    for (const v of Object.values(p.lines)) assert.ok(v.split(/\s+/).length >= 20, `${p.who}: each line is two or three sentences: ${v}`);
    assert.ok(p.claim.startsWith("I am "), `${p.who}: the claim starts with I am`);
    for (const l of FORGE_LINES) assert.ok(p.lines[l.field].startsWith(l.prefix + " "), `${p.who}: ${l.pillar} starts with "${l.prefix}": ${p.lines[l.field]}`);
    for (const s of [p.claim, ...Object.values(p.lines)]) {
      // test 1, could it go on a to-do list: no schedules and no task verbs
      assert.ok(!/\b(every (day|week|morning)|each (day|week)|daily|weekly|once a)\b/i.test(s), `${p.who}: reads like a schedule: ${s}`);
      assert.ok(!/^I am (planning|keeping|asking|writing|handing|reviewing|noticing|checking)\b/.test(s), `${p.who}: reads like a task: ${s}`);
    }
    assert.equal(Object.keys(p.lines).length, 5, `${p.who} has all five letters`);
  }
  for (const l of FORGE_LINES) assert.ok(Object.values(PRACTICE_STARTERS[l.pillar]).every((x) => x.length > 0), `${l.pillar} has practices for the blueprint`);
});

test("examples follow the seat: matching words find the written person, anything else gets its own", async () => {
  const { seatKey, peopleFor } = await import("../src/content/identityExamples");
  assert.equal(seatKey("Store owner"), "owner");
  assert.equal(seatKey("RN on a cardiac floor"), "nurse");
  assert.equal(seatKey("middle school teacher"), "teacher");
  assert.equal(seatKey("account rep"), "sales");
  assert.equal(seatKey("youth pastor"), "pastor");
  assert.equal(seatKey("employee"), "employee");
  assert.equal(seatKey("barista"), null);
  assert.equal(peopleFor("LEADING_OTHERS", "nurse", "CORE")[0].key, "nurse", "their own seat first");
  assert.equal(peopleFor("LEADING_OTHERS", "employee", "")[0].key, "employee");
  assert.equal(peopleFor("PERSONAL", "barista", "").length, 4, "a few people, not all ten");
  const own = { ...EXAMPLE_PEOPLE[0], key: "own", who: "Barista (written for your seat)" };
  assert.equal(peopleFor("PERSONAL", "barista", "", own)[0].who, "Barista (written for your seat)", "written for them comes first");
});

test("examples the AI writes for a seat are checked before anyone sees them", async () => {
  const { parseSeatExamples } = await import("../src/lib/ai");
  const tail = "When the line is out the door, I still look each customer in the eye. People leave a little better than they came in.";
  const line = (s: string) => `I am a barista who ${s}. ${tail}`;
  const start = { lineO: "I know I'm on course when", why: "This matters to me because", lineG: "To close the gap, I am learning to", lineE: "When it gets hard, I" } as const;
  const st = (f: keyof typeof start, s: string) => `${start[f]} ${s}. ${tail}`;
  const good = { claim: "I am a barista, and I lead from behind the counter.", statement: "I am a barista who makes every customer feel seen, even on the busiest morning.", lines: { destination: line("is the one the new hires learn from"), lineO: st("lineO", "I notice who is having a rough day"), why: st("why", "the regulars start their day with us"), lineG: st("lineG", "ask for feedback and use it"), lineE: st("lineE", "keep a clear head when the rush hits") } };
  assert.ok(parseSeatExamples(JSON.stringify(good), "barista"));
  assert.equal(parseSeatExamples(JSON.stringify({ ...good, statement: "A barista who cares." }), "barista"), null, "starts with I am");
  assert.equal(parseSeatExamples(JSON.stringify({ ...good, lines: { ...good.lines, lineO: "I know I'm on course when I notice." } }), "barista"), null, "two or three sentences");
  assert.equal(parseSeatExamples(JSON.stringify({ ...good, lines: { ...good.lines, why: line("works for the regulars") } }), "barista"), null, "each one starts with the words for its rule");
  assert.equal(parseSeatExamples(JSON.stringify({ ...good, lines: { ...good.lines, lineE: st("lineE", "stay steady") } }), "barista"), null, "no banned words");
  assert.equal(parseSeatExamples(JSON.stringify({ ...good, lines: { ...good.lines, why: st("why", "I work for my kids") } }), "barista"), null, "no invented family");
  assert.equal(parseSeatExamples(JSON.stringify({ ...good, lines: { ...good.lines, destination: line("wants to run the shop someday") } }), "barista"), null, "an affirmation, never a wish");
});

test("every example is an affirmation, said as true today: no wishes", async () => {
  const { ASPIRATION } = await import("../src/content/identityExamples");
  for (const p of EXAMPLE_PEOPLE) {
    for (const s of [p.claim, p.statement, ...Object.values(p.lines)]) assert.ok(!ASPIRATION.test(s), `${p.who}: a wish, not an affirmation: ${s}`);
  }
  assert.ok(ASPIRATION.test("I am a nurse growing into someone other nurses come to."));
  assert.ok(ASPIRATION.test("In a few years I want to be the one who trains new grads."));
  assert.ok(!ASPIRATION.test("I am a man who does what he says. I build. I finish what I start."));
});
