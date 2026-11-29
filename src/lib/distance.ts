/**
 * The FORGE distance check ("Where I am"): how close the driver you were this week is to the person in your own line.
 * Pure logic, shared by the pages, the actions and the tests. Positions are stored 1 to 5 and never shown as numbers.
 */
import type { PillarKey } from "@/content/types";

export const RULE_ORDER: PillarKey[] = ["F", "O", "R", "G", "E"];

/** How often they were the person in their line this week, as people see it. Index 0 is position 1. Words, never numbers. */
export const POSITIONS = ["Not yet", "Starting", "Sometimes", "Most of the time", "Consistently"] as const;
export const positionWord = (p: number | null | undefined) => (p && p >= 1 && p <= 5 ? POSITIONS[p - 1] : "");

/** The second question for each rule: name a real moment. */
export const PROOF_QUESTION: Record<PillarKey, string> = {
  F: "Where did your time actually go this week compared to where you said you're headed? Name one thing.",
  O: "If someone watched you this week, would they recognize the person in your line? What would they have seen?",
  R: "Think of the day you were most tired this week. Did your reason still pull you, or did you run on willpower? What happened?",
  G: "Name one thing you're still holding onto that the future you has let go of.",
  E: "When did pressure last hit this week? What did you do in the first few minutes?",
};

export type Evidence = "concrete" | "vague" | "missing";

const EVIDENCE_RANK: Record<Evidence, number> = { missing: 0, vague: 1, concrete: 2 };

/** One rule's result: their answer (1 to 5, never shown as a number), how real the moment they named was, and partners' answers. */
export type RuleResult = { pillar: PillarKey; position: number; evidence: Evidence | ""; partnerRating?: number | null };

const er = (e: Evidence | "") => (e ? EVIDENCE_RANK[e] : 0);
const order = (a: RuleResult, b: RuleResult) => RULE_ORDER.indexOf(a.pillar) - RULE_ORDER.indexOf(b.pillar);

/** Widest gap: the lowest answer, then the weaker moment. */
export function widestGap(rules: RuleResult[]): PillarKey | null {
  if (!rules.length) return null;
  return [...rules].sort((a, b) => a.position - b.position || er(a.evidence) - er(b.evidence) || order(a, b))[0].pillar;
}

/** Closest: the highest answer backed by a real moment. If none is backed, the highest answer. Never the widest gap. */
export function closest(rules: RuleResult[]): PillarKey | null {
  const wide = widestGap(rules);
  const pool = rules.filter((r) => r.pillar !== wide);
  if (!pool.length) return null;
  const backed = pool.filter((r) => r.evidence === "concrete");
  const from = backed.length ? backed : pool;
  return [...from].sort((a, b) => b.position - a.position || er(b.evidence) - er(a.evidence) || order(a, b))[0].pillar;
}

/** Where answers disagree: said "most of the time" or "consistently", but couldn't name a real moment. */
export function disagreesAt(r: RuleResult) {
  return r.position >= 4 && (r.evidence === "vague" || r.evidence === "missing");
}
export function disagreement(rules: RuleResult[]): PillarKey | null {
  const flagged = rules.filter(disagreesAt);
  if (!flagged.length) return null;
  // The sharpest one: the highest answer, then the thinnest moment.
  return [...flagged].sort((a, b) => b.position - a.position || er(a.evidence) - er(b.evidence) || order(a, b))[0].pillar;
}

/** Blind spot: the biggest difference between their own position and the partner's rating, both on a 0 to 1 scale. */
export function blindSpot(rules: RuleResult[]): PillarKey | null {
  const rated = rules.filter((r) => r.partnerRating != null);
  if (!rated.length) return null;
  const gap = (r: RuleResult) => Math.abs((r.position - 1) / 4 - ((r.partnerRating as number) - 1) / 3);
  const top = [...rated].sort((a, b) => gap(b) - gap(a))[0];
  return gap(top) > 0.2 ? top.pillar : null;
}

/** A plain check for a concrete moment, used when the AI isn't available. */
export function evidenceHeuristic(answer: string): Evidence {
  const t = answer.trim();
  if (t.length < 8 || /^(i\s*)?(don'?t know|dont know|not sure|n\/?a|idk|nothing|none|no)\.?$/i.test(t)) return "missing";
  const when = /\b(monday|tuesday|wednesday|thursday|friday|saturday|sunday|yesterday|today|tonight|this morning|last night|last week|this week|at \d|\d{1,2}(:\d\d)?\s?(am|pm)|o'clock|meeting|call|email|text|lunch|dinner|breakfast)\b/i;
  const story = /\b(when (i|my|we|she|he|they)|i (said|told|asked|called|went|stopped|skipped|walked|wrote|sat|took|chose|decided|snapped|yelled|left))\b/i;
  return when.test(t) || story.test(t) ? "concrete" : "vague";
}

export const EVIDENCE_NOTE_FALLBACK = "You said this is often true, but you couldn't name a real moment yet. Add one, or change your answer to fit this week.";


/** The partner's answer, in words. Stored 1 to 4. */
export const PARTNER_WORDS = ["Rarely", "Sometimes", "Often", "Almost always"] as const;
export const partnerWord = (n: number | null | undefined) => (n && n >= 1 && n <= 4 ? PARTNER_WORDS[n - 1] : "");

/** The distance report: four short sections, plus which rule each one points at. Never any numbers. */
export type DistanceReport = {
  closest: string;
  widest_gap: string;
  disagreement: string;
  partner: string;
  keys: { closest: PillarKey | null; widest: PillarKey | null; disagree: PillarKey | null; blind: PillarKey | null };
  source: "ai" | "written";
};

/** One partner's answer for one rule. */
export type PartnerView = { name: string; rating: number; example: string };
export type ReportRule = RuleResult & { name: string; line: string; partnerViews?: PartnerView[] };
/** The partners asked about this check: their first names, and whether each has answered. */
export type ReportPartner = { name: string; answered: boolean };

/** "Jamie", "Jamie and Sam", "Jamie, Sam and Lee". */
export function joinNames(names: string[]) {
  return names.length <= 1 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}`;
}

/** The middle answer, so one harsh or generous view doesn't decide the blind spot alone. Two answers meet halfway. */
export function middle(nums: number[]): number | null {
  if (!nums.length) return null;
  const a = [...nums].sort((x, y) => x - y);
  const m = Math.floor(a.length / 2);
  return a.length % 2 ? a[m] : (a[m - 1] + a[m]) / 2;
}

/** Partners who clearly see a rule differently from each other: two or more steps apart, like Rarely and Often. */
export function partnersSplit(views: PartnerView[] | undefined) {
  if (!views || views.length < 2) return false;
  const r = views.map((v) => v.rating);
  return Math.max(...r) - Math.min(...r) >= 2;
}

/** A few words of their line, to quote back to them. */
export function fewWords(line: string, n = 8) {
  const w = line.trim().replace(/[.!?]+$/, "").split(/\s+/);
  return w.length > n ? `${w.slice(0, n).join(" ")}...` : w.join(" ");
}

/** The rule each section points at, worked out the same way every time. */
export function reportKeys(rules: RuleResult[]): DistanceReport["keys"] {
  return { closest: closest(rules), widest: widestGap(rules), disagree: disagreement(rules), blind: blindSpot(rules) };
}

/**
 * The written report, used when the AI isn't available or its answer doesn't pass the checks.
 * Plain and honest, no numbers, no praise.
 */
export function writtenReport(rules: ReportRule[], partners: ReportPartner[] = []): DistanceReport {
  const keys = reportKeys(rules);
  const by = (k: PillarKey | null) => rules.find((r) => r.pillar === k);
  const c = by(keys.closest), w = by(keys.widest), d = by(keys.disagree), b = by(keys.blind);
  const q = (p: number) => `"${positionWord(p).toLowerCase()}"`;
  const quote = (line: string) => { const q = fewWords(line); return q.endsWith("...") ? `"${q}"` : `"${q}."`; };
  const closestText = c
    ? c.evidence === "concrete"
      ? `${c.name}: ${quote(c.line)} You said ${q(c.position)}, and the moment you named backs it up.`
      : `${c.name}: ${quote(c.line)} This is where you said you're closest: ${q(c.position)}.`
    : "";

  const widestText = w ? `${w.name}. You said ${q(w.position)}.${w.evidence !== "concrete" ? " You couldn't name a real moment here yet." : ""}` : "";

  const disagreeText = d ? `On ${d.name}, you said ${q(d.position)}, but you couldn't name a real moment to back it up.` : "";

  let partnerText = "";
  if (partners.length) {
    const answered = partners.filter((p) => p.answered).map((p) => p.name);
    const waiting = partners.filter((p) => !p.answered).map((p) => p.name);
    const parts: string[] = [];
    if (answered.length) {
      const said = (r: ReportRule) => joinNames((r.partnerViews ?? []).map((v) => `${v.name} said ${partnerWord(v.rating).toLowerCase()}`));
      if (b) parts.push(`${joinNames(answered)} ${answered.length > 1 ? "see" : "sees"} ${b.name} differently than you do. You said ${q(b.position)}; ${said(b)}.`);
      else parts.push(`${joinNames(answered)} ${answered.length > 1 ? "see" : "sees"} you about the way you see yourself.`);
      const split = rules.find((r) => r.pillar !== b?.pillar && partnersSplit(r.partnerViews));
      if (split) parts.push(`On ${split.name}, ${said(split)}, so they don't see it the same way.`);
    }
    if (waiting.length) parts.push(answered.length ? `Still waiting on ${joinNames(waiting)}.` : `Waiting on ${joinNames(waiting)}.`);
    partnerText = parts.join(" ");
  }
  return { closest: closestText, widest_gap: widestText, disagreement: disagreeText, partner: partnerText, keys, source: "written" };
}

/** Reads a stored report, or nothing. */
export function readReport(raw: string | null | undefined): DistanceReport | null {
  if (!raw) return null;
  try {
    const j = JSON.parse(raw);
    return j && typeof j.widest_gap === "string" ? (j as DistanceReport) : null;
  } catch {
    return null;
  }
}

/** The written text message to the partner, when the AI isn't used. */
export const partnerMessageWritten = (name: string, partnerName: string, link: string) =>
  `Hi ${partnerName}, ${name} is working on who they're becoming and asked you for an honest view. It takes about two minutes: ${link}`;

/** The one question the partner answers for each line. */
export const partnerQuestion = (name: string) => `How often does ${name} look like this person?`;

/** One rule, then and now: their answer each time, and which way it moved. */
export type Movement = { pillar: PillarKey; from: string; to: string; road: "closer" | "same" | "back" };

/** How each rule moved since the last check, in words. */
export function movement(before: { pillar: string; position: number | null }[], now: { pillar: string; position: number | null }[]): Movement[] {
  const dir = (a: number, b: number) => (b > a ? "closer" : b < a ? "back" : "same");
  return RULE_ORDER.flatMap((k) => {
    const a = before.find((r) => r.pillar === k), b = now.find((r) => r.pillar === k);
    if (!a?.position || !b?.position) return [];
    return [{ pillar: k, from: positionWord(a.position), to: positionWord(b.position), road: dir(a.position, b.position) }];
  });
}

/** One plain sentence for a rule's movement. Moving back is said plainly, without judgment. */
export function movementNote(m: Movement) {
  return m.road === "closer" ? "Closer than last time." : m.road === "back" ? "This one moved back since last time." : "Same as last time.";
}
