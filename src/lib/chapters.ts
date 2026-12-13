import { CHAPTER_COUNT } from "@/content/chapters";
import { addDays, daysBetween, mondayOf, ymd } from "@/lib/dates";

/** How each chapter's Road Test went, in the client's words, by chapter number. */
export type ChapterNotes = Record<string, { note: string; at: string }>;

export function parseNotes(json: string | null | undefined): ChapterNotes {
  try {
    const x = JSON.parse(json || "{}");
    return x && typeof x === "object" ? (x as ChapterNotes) : {};
  } catch {
    return {};
  }
}

const day = (s: string) => new Date(`${s}T12:00:00`);

/**
 * Where a person is in the eight chapters. Chapter n opens n-1 weeks after the start, and never runs ahead:
 * the chapter this week is the first one not looked back on yet. A missed week waits for them.
 */
export function chapterState(path: { startedOn: string; notes: string }, today = new Date()) {
  const notes = parseNotes(path.notes);
  const answered = new Set(Object.entries(notes).filter(([, v]) => v?.note?.trim()).map(([k]) => Number(k)));
  const since = path.startedOn ? daysBetween(day(path.startedOn), today) : -1;
  const weeksOpen = since < 0 ? 0 : Math.min(CHAPTER_COUNT, Math.floor(since / 7) + 1);
  let next: number | null = null;
  for (let n = 1; n <= CHAPTER_COUNT; n++) if (!answered.has(n)) { next = n; break; }
  const current = next && next <= weeksOpen ? next : null;
  const nextOpensOn = next && !current && path.startedOn ? ymd(addDays(day(path.startedOn), 7 * (next - 1))) : null;
  return { notes, answered, weeksOpen, next, current, nextOpensOn, allDone: next === null };
}

/** Chapter 1 opens on a Monday: today when it is Monday, else the next one. */
export function nextMonday(today = new Date()) {
  const m = mondayOf(today);
  return m === ymd(today) ? m : ymd(addDays(day(m), 7));
}

/** Picking up again: the first chapter not looked back on opens on the next Monday, and the rest follow weekly. */
export function restartFrom(next: number, today = new Date()) {
  return ymd(addDays(day(nextMonday(today)), -7 * (next - 1)));
}

/** Offered once the first 30 days are behind them: a development opportunity completed, or past day 30. */
export function chaptersDue(cycles: { startDate: Date; status: string }[], today = new Date()) {
  return cycles.some((c) => c.status === "COMPLETED" || daysBetween(c.startDate, today) + 1 > 30);
}

/** The book's chapters 1 to 8, when the book is installed. Empty when it isn't. */
export function bookChapters<T extends { number: number }>(chapters: T[]) {
  const found = chapters.filter((c) => c.number >= 1 && c.number <= CHAPTER_COUNT).sort((a, b) => a.number - b.number);
  return new Set(found.map((c) => c.number)).size === CHAPTER_COUNT ? found : [];
}
