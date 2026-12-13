import { CHAPTER_WORDS, CHAPTER_PLAN } from "@/content/chapters";
import { parseNotes } from "@/lib/chapters";
import "server-only";
import { stoppingWords } from "@/content/stopping";
import { positionWord } from "@/lib/distance";
import { FORGE_LINES } from "@/content/forgeLines";
import { getContent } from "@/content";
import { PATHWAYS, RELATIONSHIP_ROLES, BLUEPRINT_AREAS, DAY30_DECISIONS } from "@/content/program";
import { loadParticipant } from "./participant";
import { scoresFrom } from "./forge";
import { practiceSummary } from "./cycle";
import { fmt } from "./dates";
import { db } from "./db";

/** Development summary for the participant's own export. Excludes the private journal and AI conversations. */
export async function developmentSummary(userId: string, name: string) {
  const d = await loadParticipant(userId);
  const cycles = await db.developmentCycle.findMany({ where: { userId }, orderBy: { startDate: "asc" } });
  const { pack } = await getContent();
  const L: string[] = [];
  const pName = (k: string) => pack.pillars.find((p) => p.key === k)?.name ?? k;
  L.push(`# Development summary: ${name}`, `Both Hands on the Wheel, generated ${fmt(new Date(), { month: "long", day: "numeric", year: "numeric" })}`, "");
  if (d.profile) {
    L.push(`**Pathway:** ${PATHWAYS[d.profile.pathway as keyof typeof PATHWAYS]?.name}`);
    if (d.profile.priorityPillar) L.push(`**First focus rule:** ${pName(d.profile.priorityPillar)}`);
    const lines = FORGE_LINES.filter((l) => d.profile?.[l.field]);
    if (lines.length) L.push("", "## My FORGE identity", ...lines.map((l) => `- **${l.pillar}, ${l.label}:** ${d.profile![l.field]}`));
    if (d.profile.forgeStatement) L.push("", "## My statement", d.profile.forgeStatement);
  }
  if (d.identity) {
    const lv = { CORE: "Core alignment", ROLE: "Role transition", REINVENT: "Reinvention" }[d.identity.level as "CORE"];
    L.push("", "## Who I am", ...(d.identity.role ? [`**Role:** ${d.identity.role}`] : []), `**Kind of change:** ${lv}`);
    if (!d.profile?.forgeStatement && d.identity.becoming) L.push("", d.identity.becoming);
    if (d.identity.behavior) L.push("", `**Behavior that shows it:** ${d.identity.behavior}`);
    if (d.identity.personaName) L.push(`**Performance identity:** ${d.identity.personaName}`);
  }
  if (d.assessments.length) {
    L.push("", "## Where I am", "", "| Date | F | O | R | G | E |", "|---|---|---|---|---|---|");
    for (const a of d.assessments) {
      const s = scoresFrom(a);
      L.push(`| ${fmt(a.completedAt, { month: "short", day: "numeric", year: "numeric" })} | ${positionWord(s.F)} | ${positionWord(s.O)} | ${positionWord(s.R)} | ${positionWord(s.G)} | ${positionWord(s.E)} |`);
    }
    L.push("", "_Your own place on the road for each rule, measured against your own FORGE statements. FORGE is a development tool, not a validated psychometric measure._");
  }
  if (d.goals.length) {
    L.push("", "## FORGE plan");
    for (const g of d.goals) L.push(`- **${pName(g.pillar)}${g.segmentKey ? ` (segment ${g.segmentKey})` : ""}**: now: ${g.whereNow || "-"}; want: ${g.whereWant || "-"}`);
  }
  if (d.commitments.length) {
    L.push("", "## My system (Discipline by Design)");
    for (const c of d.commitments) L.push(`- ${BLUEPRINT_AREAS.find((a) => a.key === c.area)?.label}: ${c.title}${c.when ? ` (${c.when})` : ""}`);
  }
  const fasts = await db.fast.findMany({ where: { userId }, orderBy: { createdAt: "asc" } });
  if (fasts.length) {
    const user = await db.user.findUnique({ where: { id: userId }, select: { edition: true } });
    L.push("", `## ${stoppingWords(user?.edition).name}`);
    for (const f of fasts) L.push(`- ${f.title}: from ${f.startsOn}${f.endedOn ? `, ended ${f.endedOn}` : f.endsOn ? ` until ${f.endsOn}` : ""}`);
  }
  if (d.relationships.length) {
    L.push("", "## People");
    for (const r of d.relationships) L.push(`- ${r.name}, ${RELATIONSHIP_ROLES[r.role as keyof typeof RELATIONSHIP_ROLES]}, every ${r.cadenceDays} days; check-ins done: ${r.checkIns.filter((c) => c.happened).length}`);
  }
  if (cycles.length) {
    L.push("", "## 30 days");
    for (const c of cycles) {
      const ci = await db.dailyCheckIn.findMany({ where: { cycleId: c.id } });
      const s = practiceSummary(ci);
      L.push(`- ${pName(c.pillar)} from ${fmt(c.startDate, { month: "short", day: "numeric", year: "numeric" })}${c.seasonMonth ? ` (season month ${c.seasonMonth})` : ""}: ${s.done} done, ${s.partial} partial, ${s.notYet} not yet. ${c.status === "COMPLETED" ? `Day 30 decision: ${DAY30_DECISIONS[c.decision as keyof typeof DAY30_DECISIONS] ?? c.decision}.` : c.status.toLowerCase()}`);
      if (c.finalReview) L.push(`  - Final review: ${c.finalReview}`);
    }
  }
  if (d.weekly.length) {
    L.push("", "## Recent weekly look backs");
    for (const w of d.weekly) L.push(`- Week of ${fmt(w.weekOf)}: built: ${w.built || "-"}; avoided: ${w.avoided || "-"}; next: ${w.nextWeek || "-"}`);
  }
  L.push("", "_Private journal entries and AI conversations are not included in this export._");
  // Chapter by chapter: how each Road Test went, in their words.
  const chapters = await db.chapterPath.findUnique({ where: { userId } });
  const notes = chapters ? parseNotes(chapters.notes) : {};
  if (Object.keys(notes).length) {
    L.push("", `## ${CHAPTER_WORDS.name}`);
    for (const c of CHAPTER_PLAN) if (notes[String(c.n)]?.note) L.push(`- **${c.n}. ${c.title}:** ${notes[String(c.n)].note}`);
  }
  return L.join("\n");
}
