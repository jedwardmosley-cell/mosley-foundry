/**
 * My development opportunity: a client works on one or two development opportunities at a time, and that's it.
 * Each development opportunity is one 30-day cycle (DevelopmentCycle) in slot 1 or 2. Its plan, its five week 1 answers,
 * who knows your plan and its check-ins all live on the cycle, so nothing new has to be learned.
 *
 * The self-assessment shows where the client is on each rule. The goal is a 5 on every one.
 */
import type { PillarKey } from "@/content/types";
import { stepsFor } from "@/content/weekOne";

/** One development opportunity at a time. People who already have two keep both until one finishes. */
export const MAX_FOCUSES = 1;
export const FOCUS_SOURCES = { WATCH: "From my self-assessment", FEEDBACK: "From my feedback", COACH: "From my coach", OWN: "My own" } as const;
export type FocusSource = keyof typeof FOCUS_SOURCES;

const KEYS: PillarKey[] = ["F", "O", "R", "G", "E"];

type Scores = { f: number; o: number; r: number; g: number; e: number; revisedF?: number | null; revisedO?: number | null; revisedR?: number | null; revisedG?: number | null; revisedE?: number | null };

/** Each pillar's score, using the client's revised score where they gave one. */
export function pillarScores(a: Scores): Record<PillarKey, number> {
  return { F: a.revisedF ?? a.f, O: a.revisedO ?? a.o, R: a.revisedR ?? a.r, G: a.revisedG ?? a.g, E: a.revisedE ?? a.e };
}

/** The lowest-scored rule, used only to order focus ideas. The goal is a 5 on every rule; nothing is labeled a weakness. */
export function lowestRule(a: Scores | null | undefined, skip: string[] = []): PillarKey | null {
  if (!a) return null;
  const s = pillarScores(a);
  // A second development opportunity starts from the lowest rule not already being worked on.
  const keys = KEYS.filter((k) => !skip.includes(k));
  const from = keys.length ? keys : KEYS;
  return from.reduce((low, k) => (s[k] < s[low] ? k : low), from[0]);
}

/** The slot for a new opportunity, or null when the client already has one in progress (it must replace one). */
export function freeSlot(active: { slot: number }[]): 1 | 2 | null {
  if (active.length >= MAX_FOCUSES) return null;
  const used = new Set(active.map((c) => c.slot));
  return !used.has(1) ? 1 : !used.has(2) ? 2 : null;
}

/** Where to pick week 1 setup back up: the first question without an answer, then the plan, then who knows your plan. */
export function setupStep(c: { kind: string; plan: string; situation: string; feeling: string; oldResponse: string; newResponse: string; gap: string; ifThen: string }): number | "plan" | "share" {
  if (c.plan) return "share";
  const fields = stepsFor(c.kind).map((s) => s.field);
  const i = fields.findIndex((f) => !c[f]);
  return i < 0 ? "plan" : i + 1;
}

/** The focus in a few words, for cycles made before focuses had a title. */
export function focusTitle(c: { title: string; focus: string; plan: string }) {
  return c.title || c.focus || c.plan || "My development opportunity";
}

/** A day's status for one development opportunity: the first development opportunity uses status, the second uses status2. */
export function statusFor(row: { cycleId: string | null; status: string; cycle2Id?: string | null; status2?: string }, cycleId: string): string {
  if (row.cycle2Id === cycleId) return row.status2 ?? "";
  if (row.cycleId === cycleId) return row.status;
  return "";
}
