/** The Where I am check: the scoring rules, the plain proof check and the AI readers. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { widestGap, closest, disagreement, blindSpot, writtenReport, movement, movementNote, middle, joinNames, partnersSplit, partnerMessageWritten, partnerQuestion, PARTNER_WORDS, evidenceHeuristic, positionWord, POSITIONS, type RuleResult } from "../src/lib/distance";
import { parseEvidenceCheck, parseDistanceReport, parsePartnerMessage, inventsLife } from "../src/lib/ai";

const r = (pillar: RuleResult["pillar"], position: number, evidence: RuleResult["evidence"] = "concrete", partnerRating?: number): RuleResult => ({ pillar, position, evidence, partnerRating });

test("positions are words, never numbers", () => {
  assert.equal(POSITIONS.length, 5);
  assert.equal(positionWord(1), "Not yet");
  assert.equal(positionWord(5), "Consistently");
  assert.equal(positionWord(0), "");
  assert.equal(positionWord(null), "");
});

test("widest gap: the lowest answer first, then the weaker moment", () => {
  assert.equal(widestGap([r("F", 4), r("O", 2), r("R", 3), r("G", 5), r("E", 3)]), "O");
  assert.equal(widestGap([r("F", 2, "concrete"), r("O", 2, "missing"), r("R", 4), r("G", 4), r("E", 4)]), "O");
  assert.equal(widestGap([]), null);
});

test("closest: the highest answer backed by a real moment, never the widest gap", () => {
  assert.equal(closest([r("F", 5, "vague"), r("O", 4, "concrete"), r("R", 2), r("G", 3), r("E", 3)]), "O");
  // nothing backed: the highest answer
  assert.equal(closest([r("F", 5, "vague"), r("O", 3, "missing"), r("R", 1, "missing"), r("G", 4, "vague"), r("E", 3, "vague")]), "F");
  const same = [r("F", 3), r("O", 3), r("R", 3), r("G", 3), r("E", 3)];
  assert.notEqual(closest(same), widestGap(same));
});

test("disagreement: said most of the time or consistently, with no real moment", () => {
  assert.equal(disagreement([r("F", 5, "missing"), r("O", 4, "vague"), r("R", 2)]), "F");
  assert.equal(disagreement([r("F", 3, "missing"), r("O", 4), r("R", 5)]), null);
  assert.equal(disagreement([r("F", 4, "vague")]), "F");
});

test("blind spot: only when the partner sees it clearly differently", () => {
  assert.equal(blindSpot([r("F", 5, "concrete", 1), r("O", 3, "concrete", 2)]), "F");
  assert.equal(blindSpot([r("F", 5, "concrete", 4), r("O", 1, "concrete", 1)]), null);
  assert.equal(blindSpot([r("F", 3), r("O", 3)]), null, "no partner answers, no blind spot");
});

test("the plain proof check finds a real moment", () => {
  assert.equal(evidenceHeuristic("On Tuesday at the 9 am meeting I asked a question first."), "concrete");
  assert.equal(evidenceHeuristic("When my boss pushed back I said I'd look at it again."), "concrete");
  assert.equal(evidenceHeuristic("I try my best most days."), "vague");
  assert.equal(evidenceHeuristic("I usually stay calm."), "vague");
  assert.equal(evidenceHeuristic("I don't know"), "missing");
  assert.equal(evidenceHeuristic(""), "missing");
});

const STYLE = /\b(steady|steadi\w*|drift\w*|rhythm\w*|navigat\w*|resonat\w*|lean into|under pressure|accumulat\w*|compound\w*|holds?|held)\b/i;

test("the AI proof check: a note only for a close position with thin proof", () => {
  assert.deepEqual(parseEvidenceCheck('{"evidence":"concrete","note":"x"}', 5), { evidence: "concrete", note: "" });
  assert.deepEqual(parseEvidenceCheck('{"evidence":"vague","note":"Add one."}', 2), { evidence: "vague", note: "" });
  assert.equal(parseEvidenceCheck('{"evidence":"vague","note":"You placed yourself close. Add a moment."}', 4)!.note, "You placed yourself close. Add a moment.");
  assert.ok(parseEvidenceCheck('{"evidence":"missing","note":""}', 5)!.note.length > 0, "an empty note falls back to the written one");
  assert.equal(parseEvidenceCheck('{"evidence":"maybe"}', 5), null);
});

const named = (rs: RuleResult[], line = "a leader who stays calm when decisions get challenged") => rs.map((x) => ({ ...x, name: { F: "Future Focused", O: "Outcome Aware", R: "Reason Rooted", G: "Growth Oriented", E: "Emotionally Anchored" }[x.pillar], line }));

test("the written report: four plain sections, no numbers, no labels", () => {
  const rules = named([r("F", 5, "vague"), r("O", 4, "concrete"), r("R", 3), r("G", 3), r("E", 2, "missing")]);
  const rep = writtenReport(rules);
  assert.deepEqual(rep.keys, { closest: "O", widest: "E", disagree: "F", blind: null });
  assert.match(rep.closest, /^Outcome Aware: "a leader who stays calm when decisions get\.\.\."/);
  assert.match(rep.widest_gap, /^Emotionally Anchored\. You said "starting"\./);
  assert.match(rep.widest_gap, /couldn't name a real moment/);
  assert.equal(rep.disagreement, 'On Future Focused, you said "consistently", but you couldn\'t name a real moment to back it up.');
  assert.match(rep.closest, /You said "most of the time", and the moment you named backs it up\./);
  assert.equal(rep.partner, "");
  assert.equal(writtenReport(rules, [{ name: "Sam", answered: false }]).partner, "Waiting on Sam.");
  assert.equal(writtenReport(rules, [{ name: "Sam", answered: false }, { name: "Lee", answered: false }]).partner, "Waiting on Sam and Lee.");
  const withPartner = named([r("F", 5, "concrete", 1), r("O", 3, "concrete", 2), r("R", 3), r("G", 3), r("E", 2)]).map((x) => ({ ...x, partnerViews: x.partnerRating ? [{ name: "Sam", rating: x.partnerRating, example: "" }] : [] }));
  assert.match(writtenReport(withPartner, [{ name: "Sam", answered: true }]).partner, /^Sam sees Future Focused differently than you do\. You said "consistently"; Sam said rarely\.$/);
  const all = [rep, writtenReport(withPartner, [{ name: "Sam", answered: true }])].flatMap((x) => [x.closest, x.widest_gap, x.disagreement, x.partner]).join(" ");
  assert.ok(!/\d|%/.test(all), all);
  assert.ok(!/[—–]/.test(all));
  assert.ok(!STYLE.test(all), all);
  assert.ok(!/autopilot|white.?knuckle|future.?self|avoidance/i.test(all), all);
});

test("the AI report is checked before it is shown", () => {
  const ok = '{"closest":"Outcome Aware: your line about noticing your team showed up.","widest_gap":"Emotionally Anchored. You put yourself near the start.","disagreement":"","partner":"Waiting on Sam."}';
  assert.equal(parseDistanceReport(ok, false)!.partner, "", "no partner asked, no partner section");
  assert.equal(parseDistanceReport(ok, true)!.partner, "Waiting on Sam.");
  assert.equal(parseDistanceReport(ok.replace("near the start", "at 2 out of 5")), null, "no numbers");
  assert.equal(parseDistanceReport(ok.replace("showed up", "showed up on autopilot")), null, "no type names");
  assert.equal(parseDistanceReport(ok.replace("showed up", "kept its rhythm")), null);
  assert.equal(parseDistanceReport('{"closest":"","widest_gap":"x"}'), null);
});

test("the message to the partner: short, ends with the link, no lines copied in", () => {
  const link = "https://app.example/partner/abc123";
  const lines = ["a leader my team trusts with bad news", "a leader who notices what my team needs"];
  const ok = '{"message":"Hi Sam, Dana is working on who they\'re becoming and asked for your honest view. It takes about two minutes. {link}"}';
  assert.equal(parsePartnerMessage(ok, lines, link), `Hi Sam, Dana is working on who they're becoming and asked for your honest view. It takes about two minutes. ${link}`);
  assert.equal(parsePartnerMessage(ok.replace(" {link}", ""), lines, link), null, "the link has to be there");
  assert.equal(parsePartnerMessage(ok.replace("Hi Sam,", "Hi Sam, Dana wants to be a leader my team trusts with bad news."), lines, link), null, "no lines in the text");
  assert.equal(parsePartnerMessage(ok.replace("Hi Sam,", "Hi Sam, " + "word ".repeat(60)), lines, link), null, "under sixty words");
  const written = partnerMessageWritten("Dana", "Sam", link);
  assert.ok(written.endsWith(link));
  assert.ok(!/[—–]/.test(written) && !STYLE.test(written));
  assert.equal(partnerQuestion("Dana"), "How often does Dana look like this person?");
  assert.deepEqual(PARTNER_WORDS, ["Rarely", "Sometimes", "Often", "Almost always"]);
});

test("several partners: the middle answer, who is still out, and where they disagree with each other", () => {
  assert.equal(middle([]), null);
  assert.equal(middle([3]), 3);
  assert.equal(middle([1, 2]), 1.5);
  assert.equal(middle([4, 1, 2]), 2, "one generous view doesn't decide it");
  assert.equal(joinNames(["Jamie", "Sam", "Lee"]), "Jamie, Sam and Lee");
  const views = (pairs: [string, number][]) => pairs.map(([name, rating]) => ({ name, rating, example: "" }));
  const base = named([r("F", 5), r("O", 3), r("R", 3), r("G", 3), r("E", 2)]);
  const asked = base.map((x) => {
    const v = { F: views([["Jamie", 1], ["Sam", 2]]), O: views([["Jamie", 3], ["Sam", 3]]), R: views([["Jamie", 3], ["Sam", 1]]), G: views([["Jamie", 2], ["Sam", 2]]), E: views([["Jamie", 2], ["Sam", 3]]) }[x.pillar];
    return { ...x, partnerViews: v, partnerRating: middle(v.map((y) => y.rating)) };
  });
  const rep = writtenReport(asked, [{ name: "Jamie", answered: true }, { name: "Sam", answered: true }, { name: "Lee", answered: false }]);
  assert.equal(rep.keys.blind, "F");
  assert.match(rep.partner, /^Jamie and Sam see Future Focused differently than you do\. You said "consistently"; Jamie said rarely and Sam said sometimes\./);
  assert.match(rep.partner, /On Reason Rooted, Jamie said often and Sam said rarely, so they don't see it the same way\./);
  assert.match(rep.partner, /Still waiting on Lee\.$/);
  assert.ok(!/\d|%/.test(rep.partner) && !STYLE.test(rep.partner));
  assert.equal(partnersSplit(views([["Jamie", 2], ["Sam", 3]])), false);
});

test("day 30: movement per rule, in words, and moving back said plainly", () => {
  const before = [{ pillar: "F", position: 4 }, { pillar: "O", position: 3 }, { pillar: "R", position: 4 }, { pillar: "G", position: 2 }, { pillar: "E", position: 2 }];
  const now = [{ pillar: "F", position: 5 }, { pillar: "O", position: 3 }, { pillar: "R", position: 3 }, { pillar: "G", position: 2 }, { pillar: "E", position: 4 }];
  const m = movement(before, now);
  assert.deepEqual(m.map((x) => [x.pillar, x.from, x.to, x.road]), [
    ["F", "Most of the time", "Consistently", "closer"],
    ["O", "Sometimes", "Sometimes", "same"],
    ["R", "Most of the time", "Sometimes", "back"],
    ["G", "Starting", "Starting", "same"],
    ["E", "Starting", "Most of the time", "closer"],
  ]);
  assert.equal(movementNote(m[0]), "Closer than last time.");
  assert.equal(movementNote(m[2]), "This one moved back since last time.");
  assert.equal(movementNote(m[1]), "Same as last time.");
});

test("the AI can't invent a life: no kids, spouse or soccer practice they never mentioned", () => {
  const told = "someone who leads people at work a leader my team trusts with bad news";
  assert.equal(inventsLife("Your daughter's soccer practice runs late and your boss calls.", told), true);
  assert.equal(inventsLife("Your top client calls at 4 pm Friday.", told), false);
  // a parent's seat allows their children, but not their ages or their activities
  assert.equal(inventsLife("Your child calls needing help tonight.", "parent"), false);
  assert.equal(inventsLife("Your kids' soccer game starts at 5.", "parent"), true);
  assert.equal(inventsLife("Your teenager is in the car.", "parent"), true);
  // what they told us is fair to use
  assert.equal(inventsLife("You're at your son's soccer game when the call comes.", "dad who coaches my son's soccer team"), false);
});

test("the written report never mentions a situation", () => {
  const rules = named([r("F", 5, "vague"), r("O", 4, "concrete"), r("R", 3), r("G", 2), r("E", 2, "missing")]);
  const rep = writtenReport(rules, [{ name: "Sam", answered: false }]);
  assert.ok(!/situation|option|choice you made/i.test([rep.closest, rep.widest_gap, rep.disagreement, rep.partner].join(" ")));
});
