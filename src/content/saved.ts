/**
 * What a button says for a moment after it has done its job, so a save is never met with silence.
 * Wording by the build team. Draft until the author approves it.
 */
export const SAVED_STATUS: "draft" | "approved" = "draft";

export const SAVED_WORDS = {
  /** After a button that saves or updates. */
  saved: "Saved",
  /** After any other button that stays on the same screen. */
  done: "Done",
  /** On My week, after the look back is saved. */
  weekSaved: "Your look back for this week is saved.",
  weekNext: "Back to Today",
} as const;
