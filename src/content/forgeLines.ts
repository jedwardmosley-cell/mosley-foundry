import type { PathwayKey } from "./program";
import type { PillarKey } from "./types";

/**
 * FORGE STATEMENTS: five statements, one per rule. Each can run to several sentences.
 * Each starts with words that fit its rule (the author's choice): F claims who I am, O names what on course
 * looks like, R gives the reason, G names what the gap asks, E says who I am when it gets hard.
 * My statement, the one "I am" paragraph, pulls the five together.
 *
 * The questions are the author's, except O, G and E, reworded by the build team to fit the starters:
 * DRAFT FOR AUTHOR REVIEW.
 * FORGE describes who is behind the wheel. Habits, tasks and techniques belong downstream,
 * in Discipline by Design (see PRACTICE_STARTERS below).
 *
 * The hints were written by the build team and approved by the author. The examples are the author's,
 * in identityExamples.ts.
 *
 * F and R are stored in the old Destination and Why fields, so earlier answers carry over.
 */
export const FORGE_LINES_STATUS: "draft" | "approved" = "draft";

export type LineField = "destination" | "lineO" | "why" | "lineG" | "lineE";

export type ForgeLine = {
  pillar: PillarKey;
  field: LineField;
  label: string;
  question: string;
  /** What this rule is about, in one line (the author's definition, in the app's voice). */
  shapes: string;
  /** Fixed words the statement starts with. The client finishes the sentence. */
  prefix: string;
  hint: string;
};

export const FORGE_LINES: ForgeLine[] = [
  {
    pillar: "F",
    field: "destination",
    label: "Future Focused",
    question: "Who is the person I'm driving toward?",
    shapes: "Where you're going.",
    prefix: "I am",
    hint: "Describe the person you are and where that person is headed. Write a few sentences. Plans and tasks go in My system.",
  },
  {
    pillar: "O",
    field: "lineO",
    label: "Outcome Aware",
    question: "What does it look like as I get closer, and when I arrive?",
    shapes: "What it looks like as you get closer, and when you arrive.",
    prefix: "I know I'm on course when",
    hint: "Name what you see, hear and notice when you're on course. Write a few sentences. The numbers you track go in My system.",
  },
  {
    pillar: "R",
    field: "why",
    label: "Reason Rooted",
    question: "Why does this matter to me, and who is it for?",
    shapes: "Why you're going.",
    prefix: "This matters to me because",
    hint: "Name the reason underneath, and who it is for. The strongest reasons have somebody else's name on them. Write a few sentences.",
  },
  {
    pillar: "G",
    field: "lineG",
    label: "Growth Oriented",
    question: "What does the gap ask of me?",
    shapes: "The gap between where you are and where you'll be.",
    prefix: "To close the gap, I am learning to",
    hint: "Name the skills, habits and changes the gap asks of you, and how you take correction. Write a few sentences. The practice itself goes in My system.",
  },
  {
    pillar: "E",
    field: "lineE",
    label: "Emotionally Anchored",
    question: "Who am I when the day gets ugly?",
    shapes: "The emotional state it takes to be that person and get there.",
    prefix: "When it gets hard, I",
    hint: "Describe who you are when emotions run high. Write a few sentences. Techniques, like a pause or a breath, go in My system.",
  },
];

/**
 * Practices that REINFORCE a FORGE identity. These are habits and actions, so they live in
 * Discipline by Design (My system and the guided session's system step), never in FORGE.
 * Written by the build team and approved by the author.
 */
export const PRACTICE_STARTERS_STATUS: "draft" | "approved" = "approved";
export const PRACTICE_STARTERS: Record<PillarKey, Record<PathwayKey, string[]>> = {
  F: {
    PERSONAL: ["Plan my week before it starts", "Read my FORGE identity each morning"],
    LEADING_OTHERS: ["Share where we are headed at the start of each week", "Read my FORGE identity each morning"],
    ENTREPRENEURIAL: ["Spend one hour a week on the business instead of in it", "Read my FORGE identity each morning"],
  },
  O: {
    PERSONAL: ["Look back at the end of each day: what moved me forward?", "Notice when I say yes to things I do not have time for"],
    LEADING_OTHERS: ["Ask about it the same day when someone goes quiet", "Look for the cause when a problem comes back twice"],
    ENTREPRENEURIAL: ["Review my numbers every week", "Fix the system behind any complaint that repeats"],
  },
  R: {
    PERSONAL: ["Keep one promise to myself each day", "Write down why this matters once a week"],
    LEADING_OTHERS: ["Weekly one-on-one with each person on my team", "Tell my team why our work matters"],
    ENTREPRENEURIAL: ["Thank one customer or team member each week", "Check big decisions against what I value"],
  },
  G: {
    PERSONAL: ["Ask for feedback once a week and say thank you", "Learn one new thing each week"],
    LEADING_OTHERS: ["One coaching conversation each week", "Ask a question before I give an answer"],
    ENTREPRENEURIAL: ["Write down one process each week so someone else can run it", "Hand off one task a week"],
  },
  E: {
    PERSONAL: ["Pause and take one breath before I answer when I am frustrated", "Name the fear, then take the next step"],
    LEADING_OTHERS: ["Ask one question before I answer a challenge", "Stay calm when the day goes sideways so my team can too"],
    ENTREPRENEURIAL: ["Take a short walk before a hard call", "Stop and ask who else can when I want to do it all myself"],
  },
};

export const LINE_BY_FIELD = Object.fromEntries(FORGE_LINES.map((l) => [l.field, l])) as Record<LineField, ForgeLine>;

/** Joins a fixed prefix and what the client typed into one sentence. Leaves the text alone if they typed the prefix too. */
export function withPrefix(prefix: string, raw: string) {
  const t = raw.trim();
  if (!t || !prefix) return t;
  if (t.toLowerCase().startsWith(prefix.toLowerCase() + " ")) return t;
  if (prefix === "I am" && /^i'm\s+/i.test(t)) return `I am ${t.replace(/^i'm\s+/i, "")}`;
  // After a starter the sentence carries on, so a capital first word drops to lower case. "I" stays.
  const lower = prefix === "I am" ? /^(A|An|The|Someone|Somebody|Fear|When)\b/.test(t) : /^[A-Z][a-z]/.test(t) && !/^I('|\b)/.test(t);
  const first = lower ? t[0].toLowerCase() + t.slice(1) : t;
  return `${prefix} ${first}`;
}

/** The part after the prefix, for editing. Returns null when saved text does not start with the prefix (an older answer). */
export function afterPrefix(prefix: string, saved: string) {
  if (!saved) return "";
  if (!prefix) return saved;
  const re = new RegExp(`^${prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+`, "i");
  return re.test(saved) ? saved.replace(re, "") : prefix === "I am" && /^i'm\s+/i.test(saved) ? saved.replace(/^i'm\s+/i, "") : null;
}

/** A plain combination of the five FORGE statements, for clients who want a starting point without the AI. */
export function combineLines(lines: Partial<Record<LineField, string>>) {
  return FORGE_LINES.map((l) => (lines[l.field] ?? "").trim())
    .filter(Boolean)
    .map((t) => (/[.!?]$/.test(t) ? t : `${t}.`))
    .join(" ");
}

/** Just the five FORGE statements from a saved profile, for client components. */
export function fiveLines(p: Partial<Record<LineField, string | null>> | null | undefined): Partial<Record<LineField, string>> {
  return Object.fromEntries(FORGE_LINES.map((l) => [l.field, p?.[l.field] ?? ""]));
}

/** The client's own statement for each rule, from the profile, for the self-assessment and the readout. */
export function linesOf(profile: Partial<Record<LineField, string | null>> | null | undefined): Partial<Record<PillarKey, string>> {
  const out: Partial<Record<PillarKey, string>> = {};
  for (const l of FORGE_LINES) out[l.pillar] = profile?.[l.field] ?? "";
  return out;
}
