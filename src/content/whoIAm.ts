import type { PathwayKey } from "./program";
import type { IdentityLevel } from "./identity";

/**
 * WHO I AM: one activity. The role, the kind of change, five sides of one identity (F, O, R, G, E),
 * and one statement. Wording here is build-team draft: DRAFT FOR AUTHOR REVIEW.
 */
export const WHO_I_AM_STATUS: "draft" | "approved" = "draft";

/** The page's name, from the book. The menu, the journey bar and Today all use it. */
export const WHO_TITLE = "Who I am";
export const WHO_INTRO = "This is the seat of full ownership and responsibility. FORGE shapes the essential elements of identity, and here you name yours: the seat you're in, how big a turn you're making, your five lines and My statement. Everything after this page is built on what you claim here.";
export const WHO_HEADINGS = { role: "Which seat are you in?", kind: "How big a turn is this?", forge: "The Rules of the Road", statement: "My statement" };

/** The FORGE opening above the five letters, and the About FORGE fold. All in the author's words. */
export const FORGE_OPENING = {
  line: "You only ever rise to the level of who you believe you are.",
  /** About FORGE, in the author's words. */
  about: [
    "Habits don't fall apart from bad planning. They fall apart because the person behind the wheel isn't who they need to be yet. FORGE closes the distance between who you are right now and the person you keep saying you want to become.",
    "Your destination, your reasons and your road belong to you. No one else is driving your trip. But every driver runs on the same five rules: where you're going, what it looks like as you get closer, why the trip matters, the distance between where you are and where you're headed, and the calm it takes to stay at the wheel until you get there.",
    "Who you are isn't a goal you check off. It's what steers every decision you make. Research on identity-based motivation by psychologist Daphna Oyserman finds that people stick with actions that feel like \"me\" and drop the ones that don't. Change the driver, and the driving follows.",
  ],
  /** Why it's called FORGE, in the author's words. */
  why: "Metal can't be shaped cold. It's heated until it glows, then worked with a hammer while it's hot. The work doesn't weaken it. It comes out stronger. Hard seasons are the heat and the hammer. Forge ahead means two things at once: keep driving, and keep getting forged while you drive.",
  /** The five rules as a competency model. Build-team wording from the author's note: DRAFT FOR AUTHOR REVIEW. */
  model: [
    "If you've worked with a competency model, FORGE works the same way. The five rules are the five things you're measured on and grow in.",
    "Your five lines say what each rule looks like for you, in your seat. Where I am shows where you are on each one today. Your development opportunity is how you close a gap, 30 days at a time.",
  ],
  /** Is it an identity? The lead-in, the example and the closing line around the four checks. */
  checksIntro: "Run your statement through four checks:",
  checksExample: "\"Say no to low-paying work\" is a behavior. \"I am an owner who stays calm when money is tight\" is an identity. The second one produces the first, and a dozen others.",
  next: "Your behaviors come next, in My system and your 30 days.",
};

/** "This is about me as a ___." Ordered so the likeliest role for the pathway comes first. */
export const ROLE_PICKS: Record<PathwayKey, string[]> = {
  PERSONAL: ["parent", "employee", "project lead", "manager", "teacher", "nurse", "salesperson", "coach", "pastor", "owner"],
  LEADING_OTHERS: ["manager", "project lead", "teacher", "nurse", "coach", "pastor", "employee", "parent", "salesperson", "owner"],
  ENTREPRENEURIAL: ["owner", "salesperson", "manager", "coach", "project lead", "pastor", "employee", "teacher", "nurse", "parent"],
};

/** The three kinds of change, as equal choices. Names and one-liners from the author's brief. */
export const KIND_NOTE = "None ranks above another. You choose, and you can change it later.";

/** Adds "a" or "an" unless the role already starts with one, or with my, the or our. */
export function withArticle(role: string) {
  const r = role.trim();
  if (!r) return "";
  if (/^(a|an|the|my|our)\s/i.test(r)) return r;
  return `${/^[aeiou]/i.test(r) ? "an" : "a"} ${r}`;
}

/** "Who am I becoming?" becomes "As a manager, who am I becoming?" */
export function asRole(question: string, role: string) {
  const r = withArticle(role);
  return r ? `As ${r}, ${question[0].toLowerCase()}${question.slice(1)}` : question;
}

/**
 * How the AI coaches for each kind of change (the author's brief).
 * The AI never tells a client they chose the wrong kind. If what they write sounds like another kind,
 * it may ask one question. The client decides.
 */
export const KIND_GUIDANCE: Record<IdentityLevel, string> = {
  CORE: "Core alignment: the person already is this. Help them name what is true and where their actions have drifted from it. Do not push for a new identity.",
  ROLE: "Role transition: the person is stepping into something new while the old role still pulls. Help them name what they are leaving, what made them good before that will not carry over, and who they are now.",
  REINVENT: "Reinvention: the person is becoming someone substantially different. Go slower. Ask more before offering a statement. Expect it to feel untrue at first, and never push a claim they do not believe. Suggest smaller first moves and bringing it to their coach.",
};
export const KIND_RULE = "Never tell the person they chose the wrong kind of change. If what they write sounds like a different kind, you may ask one question about it. The person decides.";
