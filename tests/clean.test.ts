import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanText, cleanPack } from "../src/content/clean";
import { publicPack } from "../src/content/public-pack";

test("Ed's name and Ed's mentor are cleaned out of book text", () => {
  assert.equal(cleanText("Ed watches two consultants. They own it."), "A leader watches two consultants. They own it.");
  assert.equal(cleanText("The executive Ed coaches has quiet turnover."), "The executive has quiet turnover.");
  assert.equal(cleanText("the person I am building up, whose potential I see the way Ed's mentor saw his"), "the person I am building up");
  assert.equal(
    cleanText("A life built around growth needs people built around growth. Ed's mentor spent thirty seconds saying something true. Someone did that for you. Do it for someone else."),
    "A life built around growth needs people built around growth.",
  );
  assert.equal(cleanText("Ed at the Insurance Company"), "The Leader at the Insurance Company");
  assert.equal(cleanText("Edward and Eddie stay."), "Edward and Eddie stay.", "only the name Ed");
});

test("the lesson about Ed's mentor is left out", () => {
  const p = cleanPack({ ...publicPack, edsLessons: [{ chapter: "c", title: "The Mentor", setup: "Ed's mentor changed his life.", prompts: [] }, { chapter: "c", title: "The Staring Problem", setup: "Ed stumbles.", prompts: [] }] });
  assert.deepEqual(p.edsLessons.map((e) => e.title), ["The Staring Problem"]);
  assert.equal(p.edsLessons[0].setup, "A leader stumbles.");
});

test("the street-name story is retired: its paragraphs are left out, everything else stays", async () => {
  const { dropRetired, dropRetiredMd, cleanPack } = await import("../src/content/clean");
  assert.equal(dropRetired("It sat on Dempster Street, a straight shot."), "");
  assert.equal(dropRetired("Know where you're going."), "Know where you're going.");
  const long = "First sentence stays. " + "Filler that stays. ".repeat(90) + "Then it turned into Thacker Street. Last sentence stays.";
  const out = dropRetired(long);
  assert.ok(!/Thacker/.test(out) && out.startsWith("First sentence stays.") && out.endsWith("Last sentence stays."));
  const md = "## F\n\n### From the road\nI was on Dempster Street when the sign said Miner Street.\n\n### Why it works\nIt works.";
  assert.equal(dropRetiredMd(md), "## F\n\n### From the road\n\n### Why it works\nIt works.");
  const { publicPack } = await import("../src/content/public-pack");
  const p = structuredClone(publicPack);
  p.pillars[0].rule = { heading: "Rule 1", paragraphs: ["Keep this.", "Same road, renamed Hard Work Avenue.", "And that's all a name is.", "Keep this too."] };
  assert.deepEqual(cleanPack(p).pillars[0].rule!.paragraphs, ["Keep this.", "Keep this too."]);
});
