import type { PillarKey } from "./types";

/**
 * QUICK-PICK OPTIONS: DRAFT FOR AUTHOR REVIEW.
 *
 * These lists replace typing with tapping. They are written by the build team in the
 * program's plain voice and are NOT quotations from the book or workbook. Each list
 * is shown in the app with a "Draft options" label until the author approves it.
 * To approve a list, change its `status` to "approved". To edit, change the text.
 *
 * Lists marked `basis: "ch10"` follow examples named in Chapter 10's design inventory;
 * `basis: "workbook"` follow the workbook's lowest-pillar guidance in paraphrase.
 */
export type OptionList = { status: "draft" | "approved"; basis?: "ch10" | "workbook"; options: string[] };

/** Starter behaviors for a 30-day cycle, per pillar. */
export const CYCLE_FOCUS: Record<PillarKey, OptionList> = {
  F: { status: "draft", basis: "workbook", options: [
    "Checking big decisions against my destination before I commit",
    "Keeping urgent requests from moving my weekly priorities",
    "Saying no to opportunities outside my lane",
  ] },
  O: { status: "draft", basis: "workbook", options: [
    "Reading my early signals every week, before the final numbers come in",
    "Acting on an early signal before the results confirm it",
    "Asking my team what they are seeing before the numbers arrive",
  ] },
  R: { status: "draft", basis: "workbook", options: [
    "Staying with the work when it stops being convenient",
    "Reconnecting with my why at the start of each hard day",
    "Naming it out loud when I am tempted to quietly pull back",
  ] },
  G: { status: "draft", basis: "workbook", options: [
    "Asking what friction is telling me before I push harder",
    "Taking feedback without defending or explaining",
    "Changing my approach when a pattern stalls",
  ] },
  E: { status: "draft", basis: "workbook", options: [
    "Pausing before I answer when a decision gets challenged",
    "Staying calm in conversations that used to set me off",
    "Recovering quickly after I react, and repairing it",
  ] },
};

/** Where the practice showed up today (daily check-in tags). */
export const CHECKIN_TAGS: OptionList = { status: "draft", options: [
  "In a meeting", "One-on-one", "With my team", "With a client or customer", "At home", "On my own",
] };

/** Quick picks for each Vehicle Controls area. */
export const BLUEPRINT_PICKS: Record<string, OptionList> = {
  ROUTINES: { status: "approved", basis: "ch10", options: ["Fifteen minutes before the day starts", "Reading", "Journaling", "Prayer or quiet reflection", "Moving my body", "Reading My statement"] },
  WEEKLY: { status: "approved", basis: "ch10", options: ["Plan the week ahead", "Look back: did I do what I said?", "Check my three signals"] },
  ACCOUNTABILITY: { status: "approved", options: ["Share My statement with my partner", "Every-other-week check-in call", "Text my partner my development opportunity each Monday"] },
  MENTORING: { status: "approved", basis: "ch10", options: ["Monthly call with my mentor", "Regular session with my coach", "Bring one crossroads decision to my mentor"] },
  MENTEES: { status: "approved", basis: "ch10", options: ["Weekly time with someone I am developing", "Teach one thing I am practicing", "Name the potential I see in someone, out loud"] },
  GROUPS: { status: "approved", basis: "ch10", options: ["Weekly peer group", "Mastermind", "A class or cohort", "Community of practice"] },
  RELATIONSHIPS: { status: "approved", options: ["Reach out to one person in my circle each week", "Coffee conversation, nothing to ask for", "Thank-you note to someone who helped me"] },
  LEARNING: { status: "approved", basis: "ch10", options: ["A book I am working through right now", "A course or certification", "A podcast worth becoming like", "Audit my feed"] },
  LEADERSHIP: { status: "approved", options: ["Every commitment gets an owner, a date, and a follow-up", "Follow up on what my team said they would do", "Delegate one task I am still doing myself"] },
  REVIEW: { status: "approved", options: ["Quarterly destination check", "Monthly look at My system", "Take Where I am again every 90 days"] },
};

/** Purpose quick picks per relationship role. */
export const RELATIONSHIP_PURPOSE: Record<string, OptionList> = {
  MENTOR: { status: "draft", basis: "ch10", options: ["Perspective from further up the road", "Tells me the truth at a crossroads"] },
  COACH: { status: "draft", basis: "ch10", options: ["Watches my blind spots", "Checks that I do what I said I would do"] },
  ACCOUNTABILITY_PARTNER: { status: "draft", options: ["Checks on My statement", "Checks on my development opportunity each week", "Won't let me manage around my blind spots"] },
  MENTEE: { status: "draft", basis: "ch10", options: ["Someone I am pouring into", "Developing them for a bigger role"] },
  GROUP: { status: "draft", basis: "ch10", options: ["Peers pointed toward growth", "Study and accountability"] },
  DIRECT_REPORT: { status: "draft", options: ["Developing them into a leader", "Weekly one-on-one", "Clear expectations and follow-up"] },
};

/** Check-in frequency choices (days). Shared, not curriculum. */
export const CADENCES = [
  { days: 7, label: "Every week" },
  { days: 14, label: "Every 2 weeks" },
  { days: 30, label: "Every month" },
  { days: 90, label: "Every quarter" },
];

/**
 * Development opportunity ideas by seat (the keys from seatKey in identityExamples.ts), driven by My statement rather than one rule.
 * A mix of "build or do something" and "change how I respond". Shown under the focus box. Build-team draft, for author review.
 */
export const FOCUS_IDEAS_STATUS: "draft" | "approved" = "draft";
export const FOCUS_IDEAS: Record<string, string[]> = {
  parent: ["Make time with my kids four evenings a week", "One-on-one time with each of my kids every week", "Stay calm when the morning falls apart", "Phones away at dinner"],
  pastor: ["Lead a small group", "Raise up two new leaders", "Visit one family a week", "Listen fully before I answer criticism"],
  owner: ["Revamp our operating model", "Hand off one thing I still do myself", "Build a weekly numbers review with my team", "Stay calm when cash gets tight"],
  manager: ["Have a real one-on-one with each person every week", "Delegate one decision I keep making myself", "Run shorter, clearer team meetings", "Pause before I answer when a decision gets challenged"],
  project: ["Get the project back on schedule", "Set up a weekly risk review", "Bring bad news early instead of late", "Stay calm on deadline"],
  coach: ["Fill my practice with the right clients", "Get feedback after every session", "Write my coaching approach on one page", "Stay curious when a client pushes back"],
  employee: ["Finish the project I keep putting off", "Ask my manager for feedback every Friday", "Learn one skill the next role needs", "Keep my voice even when things get tense"],
  teacher: ["Check in with one quiet student every day", "Try one new way to teach a hard unit", "Leave school at a set time three days a week", "Stay calm when the room gets loud"],
  nurse: ["Train a new grad on our unit", "Take my full break every shift", "Speak up early when something feels off", "Leave the shift at the door when I get home"],
  sales: ["Ask every client for one referral", "Call ten past clients just to check in", "Review every lost deal and learn one thing", "Make the next call after a no"],
  general: ["Make time for the people who matter most", "Start the thing I keep putting off", "Build a morning that sets up the day", "Pause before I react when the day gets hard"],
};
