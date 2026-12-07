/**
 * The workbook's note about the middle answer speaks of "a score of 3". In the app the person never sees
 * a number: the middle answer is the word "Sometimes". This rewords only the opening, so the rest of the
 * workbook's sentence stays as the author wrote it and none of it is stored here.
 * Wording by the build team. Draft until the author approves it.
 */
import { POSITIONS } from "@/lib/distance";

export const THREE_NOTE_STATUS: "draft" | "approved" = "draft";

/** What replaces "A score of 3". */
export const THREE_NOTE_OPENING = `An answer of "${POSITIONS[2]}"`;

/** The workbook's note, with its number turned into the word the person picks. */
export function threeNoteForApp(note: string): string {
  return note.replace(/\ba score of (3|three)\b/i, THREE_NOTE_OPENING);
}
