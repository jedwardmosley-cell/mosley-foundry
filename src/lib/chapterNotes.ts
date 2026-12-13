import "server-only";
import { db } from "@/lib/db";
import { chapterState, parseNotes } from "@/lib/chapters";

/** Shared with My week, which asks the same question on the weekend. An empty answer leaves an earlier one alone. */
export async function keepChapterNote(userId: string, chapter: number, note: string) {
  const path = await db.chapterPath.findUnique({ where: { userId } });
  if (!path || path.status !== "ACTIVE" || !note.trim()) return;
  // Only a chapter that has opened can be looked back on.
  if (chapter > chapterState(path).weeksOpen) return;
  const notes = parseNotes(path.notes);
  notes[String(chapter)] = { note: note.trim(), at: new Date().toISOString() };
  const done = chapterState({ ...path, notes: JSON.stringify(notes) }).allDone;
  await db.chapterPath.update({ where: { userId }, data: { notes: JSON.stringify(notes), status: done ? "DONE" : "ACTIVE" } });
}
