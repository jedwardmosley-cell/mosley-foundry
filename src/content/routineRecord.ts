/**
 * The record of the week: what the client said on the day, laid out when they look back.
 * "Did it" and "Didn't" were approved by the author. The rest is wording by the build team, a draft until approved.
 */
export const ROUTINE_ANSWER_STATUS: "draft" | "approved" = "approved";
export const ROUTINE_RECORD_STATUS: "draft" | "approved" = "draft";

/** The two answers on a routine's card on Today. Both are one tap. */
export const ROUTINE_ANSWERS = { did: "Did it", didnt: "Didn't" } as const;

export const RECORD_WORDS = {
  /** A scheduled day that got neither answer. The app never guesses. */
  blank: "No answer",
  heading: "What I recorded this week",
  intro: "This is what you said on the day. Write your look back from it.",
  opportunity: "My development opportunity",
  people: "My people",
  noPeople: "No check-ins recorded this week.",
  /** For the coach, above the client's routines. */
  coachHeading: "This week, as recorded on the day",
  /** Names the check-in answers in the record. */
  status: { DONE: "Done", PARTIAL: "Partial", NOT_YET: "Not yet" } as Record<string, string>,
} as const;
