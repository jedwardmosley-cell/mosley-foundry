/**
 * Editions: the same app built on a different book. Both Hands on the Wheel is the default.
 * The Road to Renewal opens with an access code. Everything works the same; the name, the look and the book change.
 */

/**
 * The Road to Renewal is hidden for now, at the author's request: no one is offered it when they start, Settings
 * shows no book switch, and codes and the book choice can't open it. Anyone already in it keeps it, and can switch
 * to Both Hands in Settings. Set this to true to offer it again; nothing else needs to change.
 */
export const RENEWAL_OPEN = false;
export const EDITIONS = {
  BOTH_HANDS: { key: "BOTH_HANDS", name: "Both Hands on the Wheel", tagline: "Mosley Foundry", className: "" },
  RENEWAL: { key: "RENEWAL", name: "The Road to Renewal", tagline: "Faith, Discipline, and the Journey to Lasting Change", className: "edition-renewal" },
} as const;
export type EditionKey = keyof typeof EDITIONS;

export function editionOf(key: string | null | undefined) {
  return EDITIONS[(key && key in EDITIONS ? key : "BOTH_HANDS") as EditionKey];
}

/** Codes are typed by hand, so case, spaces and dashes don't matter. */
export function normalizeCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

type CodeRow = { active: boolean; expiresAt: Date | null; maxUses: number | null; uses: number };
/** Why a code can't be used right now, or null when it can. */
export function codeProblem(c: CodeRow | null, now = new Date()): "unknown" | "off" | "expired" | "full" | null {
  if (!c) return "unknown";
  if (!c.active) return "off";
  if (c.expiresAt && c.expiresAt < now) return "expired";
  if (c.maxUses != null && c.uses >= c.maxUses) return "full";
  return null;
}
