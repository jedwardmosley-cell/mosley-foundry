"use server";
import { requireMember } from "@/lib/membershipServer";
import { z } from "zod";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { parse, pillarKey, score } from "@/lib/validation";
import { FORGE_LINES } from "@/content/forgeLines";
import type { PillarKey } from "@/content/types";
import { getContent } from "@/content";
import { RULE_ORDER, PROOF_QUESTION, EVIDENCE_NOTE_FALLBACK, evidenceHeuristic } from "@/lib/distance";
import { aiAllowedFor, writeReport } from "@/lib/distanceReport";
import { evidenceCheckAI } from "@/lib/ai";

const participant = () => requireMember(); // saving needs the trial or a membership
const base = (runId: string) => `/assessment/check/${runId}`;
const fromStart = (fd: FormData) => fd.get("from") === "start";
const q = (fd: FormData) => (fromStart(fd) ? "&from=start" : "");

/** The person's own run, with its rules, or nothing. */
async function myRun(userId: string, runId: string) {
  const run = await db.distanceRun.findFirst({ where: { id: runId, userId }, include: { rules: true, partners: true } });
  if (!run) throw new Error("Not found");
  return run;
}

const aiAllowed = aiAllowedFor;

/**
 * Starts the check, or picks up an unfinished one. Every rule needs its line first:
 * the check measures the person against their own future self, so a missing line sends them back to write it.
 */
export async function startDistance(fd: FormData) {
  const u = await participant();
  const kind = fd.get("kind") === "DAY30" ? "DAY30" : "SETUP";
  const cycleId = String(fd.get("cycleId") ?? "") || null;
  const profile = await db.profile.findUnique({ where: { userId: u.id } });
  const missing = FORGE_LINES.filter((l) => !String(profile?.[l.field] ?? "").trim());
  if (missing.length) {
    const letters = missing.map((l) => l.pillar).join("");
    // In the kickoff they go back to the five FORGE statements inside the kickoff; elsewhere, to Who I am.
    redirect(fromStart(fd) ? `/start?step=1&part=2&missingLines=${letters}` : `/identity?missingLines=${letters}#forge`);
  }
  const next = String(fd.get("next") ?? "");
  const asked = next === "/season" || /^\/cycle\?id=[a-z0-9]{10,40}$/.test(next) ? next : "";
  const cycle = asked.startsWith("/cycle") ? await db.developmentCycle.findFirst({ where: { id: asked.split("=")[1], userId: u.id }, select: { id: true } }) : null;
  const returnTo = asked.startsWith("/cycle") && !cycle ? "" : asked;
  const open = await db.distanceRun.findFirst({ where: { userId: u.id, completedAt: null }, orderBy: { startedAt: "desc" }, include: { rules: true } });
  if (open) {
    if (returnTo) await db.distanceRun.update({ where: { id: open.id }, data: { returnTo, cycleId: cycle?.id ?? open.cycleId } });
    redirect(`${base(open.id)}?${resumeAt(open.rules)}${q(fd)}`);
  }
  // Any check after the first is a retake: fresh situations, and the results show how far each rule moved.
  const previous = await db.distanceRun.findFirst({ where: { userId: u.id, completedAt: { not: null } }, orderBy: { completedAt: "desc" }, select: { id: true } });
  const run = await db.distanceRun.create({
    data: {
      userId: u.id, kind: previous || returnTo ? "DAY30" : kind, cycleId: cycle?.id ?? cycleId, previousRunId: previous?.id ?? null, returnTo,
      rules: { create: FORGE_LINES.map((l) => ({ pillar: l.pillar, line: String(profile?.[l.field] ?? "").trim() })) },
    },
  });
  redirect(`${base(run.id)}?rule=F&step=road${q(fd)}`);
}

/** Where to pick up an unfinished run: the first rule not yet answered. A rule is answered once its moment is saved. */
function resumeAt(rules: { pillar: string; position: number | null; evidence: string }[]) {
  for (const k of RULE_ORDER) {
    const r = rules.find((x) => x.pillar === k);
    if (!r || r.position == null) return `rule=${k}&step=road`;
    if (!r.evidence) return `rule=${k}&step=proof`;
  }
  return "rule=E&step=proof";
}

/** Check 1: how often they were the person in their statement this week. */
export async function saveRoad(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ runId: z.string(), pillar: pillarKey, position: score }), fd);
  await myRun(u.id, d.runId);
  await db.distanceRule.update({ where: { runId_pillar: { runId: d.runId, pillar: d.pillar } }, data: { position: d.position } });
  redirect(`${base(d.runId)}?rule=${d.pillar}&step=proof${q(fd)}`);
}

/**
 * The second question: a real moment. The answer is checked for one. Saying "most of the time" or "consistently"
 * with no real moment gets a note, and the person chooses: add a moment, change their answer, or keep going.
 * Nothing is blocked. Then the next rule, or the end.
 */
export async function saveProof(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ runId: z.string(), pillar: pillarKey, proof: z.string().trim().max(3000).default("") }), fd);
  const run = await myRun(u.id, d.runId);
  const rule = run.rules.find((r) => r.pillar === d.pillar)!;
  const position = rule.position ?? 3;
  const ai = (await aiAllowed(u.id)) && d.proof ? await evidenceCheckAI({ line: rule.line, question: PROOF_QUESTION[d.pillar], answer: d.proof, position }).catch(() => null) : null;
  const evidence = ai?.evidence ?? (d.proof ? evidenceHeuristic(d.proof) : "missing");
  const note = ai ? ai.note : evidence !== "concrete" && position >= 4 ? EVIDENCE_NOTE_FALLBACK : "";
  await db.distanceRule.update({ where: { id: rule.id }, data: { proof: d.proof, evidence, evidenceNote: note } });
  if (note) redirect(`${base(d.runId)}?rule=${d.pillar}&step=proof&look=1${q(fd)}`);
  await nextRule(u.id, d.runId, d.pillar, fd);
}

/** After the note: keep the answer as it is and go on. */
export async function keepProof(fd: FormData) {
  const u = await participant();
  const d = parse(z.object({ runId: z.string(), pillar: pillarKey }), fd);
  await myRun(u.id, d.runId);
  await nextRule(u.id, d.runId, d.pillar, fd);
}

/** On to the next rule, or, after E, the end of the check and the results. */
async function nextRule(userId: string, runId: string, pillar: PillarKey, fd: FormData) {
  const next = RULE_ORDER[RULE_ORDER.indexOf(pillar) + 1];
  if (next) redirect(`${base(runId)}?rule=${next}&step=road${q(fd)}`);
  await finishRun(userId, runId);
  redirect(`${base(runId)}/done${fromStart(fd) ? "?from=start" : ""}`);
}

/** Closes the run. The five positions are also kept in the older format, so setup progress, choosing a development opportunity and the season page keep working. */
async function finishRun(userId: string, runId: string) {
  const run = await myRun(userId, runId);
  if (run.completedAt) return;
  const pos = (k: PillarKey) => run.rules.find((r) => r.pillar === k)?.position ?? 1;
  const [a, report] = await Promise.all([
    db.assessment.create({ data: { userId, instrument: "FORGE_DISTANCE", f: pos("F"), o: pos("O"), r: pos("R"), g: pos("G"), e: pos("E") } }),
    writeReport(run),
  ]);
  await db.distanceRun.update({ where: { id: runId }, data: { completedAt: new Date(), assessmentId: a.id, report: JSON.stringify(report) } });
}
