"use server";
import { z } from "zod";
import { timingSafeEqual } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { hashPassword } from "@/lib/password";
import { clearForgeCache } from "@/content/forgeSource";
import { clearContentCache } from "@/content";

export type SetupState = { error?: string; ok?: string; values?: Record<string, string> } | undefined;

function tokenOk(given: unknown) {
  // Spaces or a line break around the token, from copying it out of Vercel, don't count.
  const expected = (process.env.SETUP_TOKEN ?? "").trim();
  if (expected.length < 16 || typeof given !== "string") return false;
  const a = Buffer.from(given.trim()), b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const adminSchema = z.object({
  org: z.string().trim().min(1, "Enter an organization name").max(120),
  name: z.string().trim().min(1, "Enter your name").max(120),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  password: z.string().min(12, "Use at least 12 characters").max(200),
});

/** Creates the first administrator and organization. Only works while no administrator exists. */
export async function createFirstAdmin(_: SetupState, fd: FormData): Promise<SetupState> {
  // Echo back non-secret fields so a mistake does not wipe the form.
  const values = { org: String(fd.get("org") ?? ""), name: String(fd.get("name") ?? ""), email: String(fd.get("email") ?? "") };
  const fail = (error: string) => ({ error, values });
  if (!tokenOk(fd.get("token"))) return fail("Setup token is missing or wrong.");
  if (await db.user.count({ where: { role: "ADMIN", isDemo: false } })) return fail("An administrator already exists. Sign in instead.");
  const r = adminSchema.safeParse(Object.fromEntries(fd));
  if (!r.success) return fail(r.error.issues[0].message);
  if (await db.user.findUnique({ where: { email: r.data.email } })) return fail("That email is already registered.");
  const org = await db.organization.create({ data: { name: r.data.org } });
  await db.user.create({ data: { email: r.data.email, name: r.data.name, role: "ADMIN", orgId: org.id, passwordHash: hashPassword(r.data.password) } });
  revalidatePath("/setup");
  return { ok: "Administrator created. You can sign in now." };
}

function looksLikePack(x: unknown): boolean {
  const p = x as { kind?: string; pillars?: unknown[]; chapters?: unknown[] };
  return p?.kind === "licensed" && Array.isArray(p.pillars) && p.pillars.length === 5 && Array.isArray(p.chapters);
}
function looksLikeChapterText(x: unknown): boolean {
  const p = x as { kind?: string; chapters?: { number?: unknown; opening?: unknown; lessons?: unknown }[] };
  return p?.kind === "chapter-text" && Array.isArray(p.chapters) && p.chapters.length > 0 && p.chapters.every((c) => typeof c.number === "number" && Array.isArray(c.opening) && Array.isArray(c.lessons));
}
function looksLikeEntrepreneur(x: unknown): boolean {
  const p = x as { pillars?: Record<string, unknown>; owner?: unknown };
  return !!p?.pillars && ["F", "O", "R", "G", "E"].every((k) => k in p.pillars!) && !!p.owner;
}

/** Stores the licensed content pack in the database. Requires the setup token every time. */
export async function uploadContent(_: SetupState, fd: FormData): Promise<SetupState> {
  if (!tokenOk(fd.get("token"))) return { error: "Setup token is missing or wrong." };
  const done: string[] = [];
  const looksLikeRenewal = (x: unknown) => looksLikePack(x) && (x as { edition?: string }).edition === "RENEWAL";
  for (const [field, key, check] of [["pack", "pack", looksLikePack], ["entrepreneur", "entrepreneur", looksLikeEntrepreneur], ["renewal", "pack-renewal", looksLikeRenewal], ["chapters", "chapter-text", looksLikeChapterText]] as const) {
    const f = fd.get(field);
    if (!(f instanceof File) || f.size === 0) continue;
    if (f.size > 2_000_000) return { error: `${f.name} is too large.` };
    let json: unknown;
    try { json = JSON.parse(await f.text()); } catch { return { error: `${f.name} is not valid JSON.` }; }
    if (!check(json)) return { error: `${f.name} does not look like the ${key === "pack" ? "pack.json" : key === "pack-renewal" ? "pack-renewal.json" : key === "chapter-text" ? "chapter-text.json" : "entrepreneur.json"} file.` };
    await db.contentPack.upsert({ where: { key }, create: { key, json: JSON.stringify(json) }, update: { json: JSON.stringify(json) } });
    done.push(f.name);
  }
  // The FORGE teaching cards: markdown, stored as text.
  const forge = fd.get("forge");
  if (forge instanceof File && forge.size > 0) {
    if (forge.size > 2_000_000) return { error: `${forge.name} is too large.` };
    // Phones can add a byte-order mark or Windows line endings. Neither matters.
    const md = (await forge.text()).replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const hasBook = /^#{1,2} Rule 1\b/m.test(md);
    const hasCards = /^# Cards\s*$/m.test(md);
    if (!hasBook && !hasCards) return { error: `${forge.name} does not look like forge-source.md. It has neither the Rule sections nor the teaching cards.` };
    if (!hasCards) return { error: `${forge.name} has the book text but not the app's teaching cards. Upload the combined forge-source.md from the build team: it ends with a section called Cards.` };
    if (!hasBook) return { error: `${forge.name} has the teaching cards but not the book's Rule sections. Upload the combined forge-source.md from the build team.` };
    await db.contentPack.upsert({ where: { key: "forge-source" }, create: { key: "forge-source", json: JSON.stringify({ md }) }, update: { json: JSON.stringify({ md }) } });
    done.push(forge.name);
  }
  if (!done.length) return { error: "Choose at least one file." };
  clearContentCache();
  clearForgeCache();
  revalidatePath("/", "layout");
  return { ok: `Installed: ${done.join(", ")}` };
}
