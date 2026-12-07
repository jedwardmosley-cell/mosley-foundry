/**
 * The Fast Lane: the same heading in both editions. Under it, the plain name differs, since "fasting" reads as
 * spiritual: Both Hands on the Wheel says "What I'm stopping" and The Road to Renewal says "What I'm fasting from".
 * Wording by the build team. Draft until the author approves it.
 */
import type { EditionKey } from "@/lib/edition";

export const STOPPING_STATUS: "draft" | "approved" = "draft";

type Words = {
  /** The heading, in the side list, on My system and to a coach. */
  name: string;
  /** The plain name under the heading. */
  sub: string;
  /** One line under the name. */
  plain: string;
  /** The gold word on Today's tile and in My week. */
  kind: string;
  /** The field label and the button. */
  what: string;
  /** Opens the add form, and its button. */
  addOpen: string;
  add: string;
  /** Shown when the list is empty. */
  empty: string;
};

export const STOPPING_WORDS: Record<EditionKey, Words> = {
  BOTH_HANDS: {
    name: "The Fast Lane",
    sub: "What I'm stopping",
    plain: "Something I've decided to stop doing, for a set time or for good. I answer each day on Today.",
    kind: "Stopping",
    what: "What I'm stopping",
    addOpen: "Add something I'm stopping",
    add: "Add it",
    empty: "Nothing here yet. Name one thing you've decided to stop.",
  },
  RENEWAL: {
    name: "The Fast Lane",
    sub: "What I'm fasting from",
    plain: "What I'm setting aside, for a season or for good. I answer each day on Today.",
    kind: "Fasting",
    what: "What I'm fasting from",
    addOpen: "Start a fast",
    add: "Start this fast",
    empty: "Nothing here yet. Name one thing you're setting aside.",
  },
};

export const stoppingWords = (edition: string | null | undefined): Words =>
  STOPPING_WORDS[(edition === "RENEWAL" ? "RENEWAL" : "BOTH_HANDS") as EditionKey];

/** Shared by both editions. */
export const STOPPING_COMMON = {
  kept: "Kept it",
  slipped: "Slipped",
  until: "Until (optional)",
  untilHint: "Leave it empty to keep going until you end it.",
  forGood: "No end date",
  /** Shown on the folded heading. */
  running: "running",
  none: "None yet",
  endsOn: "Until",
  started: "Started",
  end: "End it",
  ended: "Ended",
  finished: "Finished",
  remove: "Delete",
  privateNote: "Private. Your coach sees this only if you turn it on in Sharing. It never goes to the AI helper or your calendar.",
  share: "What I'm stopping or fasting from, and my daily answers",
} as const;

/** Quick picks, from the author's own list. Anything else is typed. */
export const STOPPING_PICKS = ["Doom scrolling", "Social media", "Video games", "Alcohol", "Sugar", "Chocolate", "Pork"];
