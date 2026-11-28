import type { ContentPack, EntrepreneurPack } from "./types";

/**
 * The author asked that Ed's name, and Ed's mentor, not appear in the app. The licensed pack is
 * the book's text as uploaded, so it is cleaned here as it loads: the lesson about the mentor is
 * left out, sentences about him are dropped, and Ed becomes "a leader" or "the leader".
 */
const RULES: [RegExp, string][] = [
  [/,\s*whose potential I see the way Ed's mentor saw his/g, ""],
  [/\s*Ed's mentor[^.]*\.(\s*Someone did that for you\.)?(\s*Do it for someone else\.)?/g, ""],
  [/\bEd's Lessons\b/g, "Lessons from the road"],
  [/\bEd at the Insurance Company\b/g, "The Leader at the Insurance Company"],
  [/\bThe (\w+) Ed coaches\b/g, "The $1"],
  [/(^|[.!?]\s+)Ed's\b/g, "$1The leader's"],
  [/(^|[.!?]\s+)Ed\b/g, "$1A leader"],
  [/\bEd's\b/g, "the leader's"],
  [/\bEd\b/g, "the leader"],
];

/**
 * The Dempster Street story (the street that changes names: Miner, Thacker, Hard Work Avenue, Doubt Route)
 * is retired at the author's request and won't be in the next edition. Any paragraph that tells it, or
 * draws its point about road names, is left out as the books and the FORGE source load.
 */
export const RETIRED = /\b(Dempster|Thacker|Miner Street|Hard Work Avenue|Setback Circle|Failure Street|Frustration Boulevard|Doubt Route)\b|that's all a name is|react to the label|description is only part of the definition|the map, not the territory/i;

/** A long text keeps its other sentences; a paragraph that tells the story is dropped whole. */
export function dropRetired(s: string): string {
  if (!RETIRED.test(s)) return s;
  if (s.length < 1500) return "";
  return s.split(/(?<=[.!?])\s+/).filter((x) => !RETIRED.test(x)).join(" ");
}

/** The same, for the FORGE source document: paragraphs (separated by blank lines) that tell the story are left out. */
export function dropRetiredMd(md: string): string {
  return md.split(/\n\s*\n/).map((para) => {
    if (!RETIRED.test(para)) return para;
    // Keep any heading in the block, so the document's structure stays; drop the text that tells the story.
    return para.split("\n").filter((line) => /^#/.test(line.trim())).join("\n");
  }).filter((para) => para.trim()).join("\n\n");
}

export function cleanText(s: string): string {
  return RULES.reduce((t, [re, to]) => t.replace(re, to), s).replace(/\s{2,}/g, " ").trim();
}

/** The app calls F, O, R, G and E the five rules. The workbook says "pillar"; the book's own chapter text is left as written. */
export function ruleWords(s: string): string {
  return s.replace(/\b[Yy]our FORGE statement\b/g, "My statement").replace(/\bFORGE statement\b/g, "My statement").replace(/\bpillars\b/g, "rules").replace(/\bPillars\b/g, "Rules").replace(/\bpillar\b/g, "rule").replace(/\bPillar\b/g, "Rule");
}

const BOOK_TEXT = new Set(["rule", "chapters"]);

function walk<T>(v: T, book = false): T {
  if (typeof v === "string") { const t = dropRetired(v); return (book ? cleanText(t) : ruleWords(cleanText(t))) as T; }
  if (Array.isArray(v)) return v.filter((x) => typeof x !== "string" || !RETIRED.test(x) || x.length >= 1500).map((x) => walk(x, book)) as T;
  if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, book || BOOK_TEXT.has(k))])) as T;
  return v;
}

export function cleanPack(pack: ContentPack): ContentPack {
  const p = walk(pack);
  // FORGE in the Wild (the workbook's composite profiles) is retired at the author's request.
  return { ...p, profiles: [], edsLessons: p.edsLessons.filter((e) => !/^The Mentor$/i.test(e.title) && !/\bmentor\b/i.test(e.setup ?? "")) };
}

export function cleanEntrepreneur(p: EntrepreneurPack): EntrepreneurPack {
  return walk(p);
}
