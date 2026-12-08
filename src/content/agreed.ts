/**
 * "You agreed": the commitments a coach writes after a session, and the client marking them done.
 * Wording by the build team. Draft until the author approves it.
 */
export const AGREED_STATUS: "draft" | "approved" = "draft";

export const AGREED_WORDS = {
  /** The button on the Today card and under an earlier session. */
  done: "Done",
  /** Under an earlier session once marked. The date follows. */
  doneOn: "Done on",
  /** Takes the mark back. */
  undo: "Not done yet",
  /** What the coach sees by the session. The client's first name comes first and the date follows. */
  coachSees: "marked these done on",
} as const;
