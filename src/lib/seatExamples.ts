import "server-only";
import { db } from "@/lib/db";
import { seatExamplesAI, type SeatExampleText } from "@/lib/ai";
import { aiAllowedFor } from "@/lib/distanceReport";
import { seatKey, type ExamplePerson } from "@/content/identityExamples";
import type { IdentityLevel } from "@/content/identity";

const KIND: Record<string, string> = { CORE: "core alignment: same role, becoming more fully who they already are", ROLE: "a role transition: stepping into a new seat", REINVENT: "a reinvention: becoming someone different from who they've been" };

/** The seat as a key: lowercased, spaces tidied, an article dropped. "A Head Chef" and "head chef" share one. */
export function normSeat(role: string) {
  return role.toLowerCase().replace(/\s+/g, " ").trim().replace(/^(a|an|the|my)\s+/, "").slice(0, 60);
}
// "v2": examples written as affirmations. Earlier ones (with wishes in them) are left unused and written again.
const keyFor = (seat: string, level: string, edition: string) => `v2|${edition || "BOTH_HANDS"}|${level || "CORE"}|${seat}`;

/** Only seats the written examples don't cover get their own: "barista", "head chef", "youth director". */
export const needsOwnExamples = (role: string) => !!normSeat(role) && !seatKey(role);

function asPerson(seat: string, level: string, t: SeatExampleText): ExamplePerson {
  const label = seat.charAt(0).toUpperCase() + seat.slice(1);
  return { key: "own", role: seat, who: `${label} (written for your seat)`, level: (["CORE", "ROLE", "REINVENT"].includes(level) ? level : "CORE") as IdentityLevel, ...t };
}

/** The saved examples for this person's seat, or nothing. Never calls the AI, so pages stay fast. */
export async function ownExamples(role: string, level: string, edition: string): Promise<ExamplePerson | null> {
  if (!needsOwnExamples(role)) return null;
  const seat = normSeat(role);
  const row = await db.seatExample.findUnique({ where: { key: keyFor(seat, level, edition) } }).catch(() => null);
  if (!row) return null;
  try { return asPerson(seat, level, JSON.parse(row.json) as SeatExampleText); } catch { return null; }
}

/**
 * Writes examples for a seat the written ones don't cover, once, and keeps them for anyone in the same seat.
 * Only when the AI is set up and this person allows it. Gives up after a while, so a save never hangs.
 */
export async function ensureOwnExamples(userId: string, role: string, level: string, edition: string) {
  if (!needsOwnExamples(role)) return;
  const seat = normSeat(role);
  const key = keyFor(seat, level, edition);
  if (await db.seatExample.findUnique({ where: { key }, select: { key: true } }).catch(() => null)) return;
  if (!(await aiAllowedFor(userId))) return;
  const made = await Promise.race([
    seatExamplesAI({ seat, kind: KIND[level] ?? KIND.CORE, faith: edition === "RENEWAL" }).catch(() => null),
    new Promise<null>((r) => setTimeout(() => r(null), 25000)),
  ]);
  if (made) await db.seatExample.upsert({ where: { key }, create: { key, json: JSON.stringify(made) }, update: {} }).catch(() => null);
}
