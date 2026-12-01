/**
 * WEEK 1 SETUP: the pattern a 30-day cycle interrupts. Five screens, one question each, then the plan,
 * then "Who finds out?". Weeks 2 to 4 come back to the same answers. Build-team wording from the
 * author's brief: DRAFT FOR AUTHOR REVIEW.
 */
export const WEEK_ONE_STATUS: "draft" | "approved" = "draft";

export type SetupField = "situation" | "feeling" | "oldResponse" | "newResponse" | "gap";

export const SETUP_STEPS: { field: SetupField; label: string; question: string; hint: string; show?: "E" | "G" | "five"; placeholder: string }[] = [
  { field: "situation", label: "The situation", question: "When does this happen?", hint: "Name the moment as plainly as you can: where you are, who's there, what just happened.", placeholder: "When someone pushes back on my decision in a meeting" },
  { field: "feeling", label: "The feeling (E)", question: "What do you feel in that moment?", hint: "Whatever words fit. There is no right answer.", show: "E", placeholder: "Heat in my chest. Like I'm being tested." },
  { field: "oldResponse", label: "The old response", question: "What do you usually do?", hint: "The thing the old you does on autopilot. No judgment here. Just name it.", placeholder: "I defend the decision right away." },
  { field: "newResponse", label: "The new response", question: "What does the person you're becoming do instead?", hint: "One thing you could do in that moment.", show: "five", placeholder: "Pause, take one breath, and ask one question before I answer." },
  { field: "gap", label: "The gap (G)", question: "What makes the new response hard?", hint: "What do you need to learn or let go of?", show: "G", placeholder: "Letting go of needing to have the answer already." },
];

/**
 * "Build or do something": a focus that isn't a moment to handle differently, like making time with the kids,
 * leading a group or revamping an operating model. Four questions, stored in the same fields as the five above
 * so the plan, the weekly look back and the messages work the same way.
 */
export type FocusKind = "RESPOND" | "BUILD";
export const BUILD_STEPS: typeof SETUP_STEPS = [
  { field: "situation", label: "At day 30", question: "What does it look like at day 30?", hint: "Picture it done, or well under way. What's different?", placeholder: "Dinner at home four nights a week, phones in the basket." },
  { field: "oldResponse", label: "This week", question: "What's the first step this week?", hint: "One thing you can do in the next seven days to get it moving.", placeholder: "Tell my team I'm leaving at 5:30 on Tuesdays and Thursdays." },
  { field: "newResponse", label: "Each week", question: "What will you do each week?", hint: "The thing you'll do again and again until day 30.", show: "five", placeholder: "Block four evenings on my calendar every Sunday night." },
  { field: "gap", label: "In the way", question: "What could get in the way?", hint: "Name it now, so it doesn't surprise you.", show: "G", placeholder: "Late calls that I say yes to without thinking." },
];
export const stepsFor = (kind: string | null | undefined) => (kind === "BUILD" ? BUILD_STEPS : SETUP_STEPS);
export const FOCUS_KINDS: Record<FocusKind, { label: string; line: string }> = {
  RESPOND: { label: "Change how I respond", line: "A moment you want to handle differently: what you feel, what you usually do, and what you'll do instead." },
  BUILD: { label: "Build or do something", line: "Make time, start something, lead something, change how something runs." },
};

export const FIRST_GUESS = "First guess";
export const AI_FEELING_NOTE = "Help me with this offers words you might use. It never names the feeling for you.";
export const WHO_FINDS_OUT = {
  title: "Who finds out?",
  hint: "Pick at least one person. Setup is done when someone knows.",
  empty: "When you don't do what you said, who finds out?",
  emptyHint: "My people is empty. Add one person now. They don't need the app. You'll send them your plan by text or email.",
};
/** The roles that can be the one who finds out. */
export const FINDS_OUT_ROLES = ["ACCOUNTABILITY_PARTNER", "MENTOR", "COACH", "GROUP"] as const;
export const MENTEE_ROLES = ["MENTEE", "DIRECT_REPORT"] as const;

/** The weekly look back for a "Build or do something" focus. */
export const WEEK_QUESTIONS_BUILD: Record<2 | 3 | 4, { title: string; question: string }> = {
  2: { title: "Week 2: Get it moving", question: "Is it moving? Did the first step happen?" },
  3: { title: "Week 3: Keep at it", question: "Is the weekly step working? Is what's in the way smaller?" },
  4: { title: "Week 4: Sustain It", question: "What keeps this going after day 30?" },
};
export const weekQuestionsFor = (kind: string | null | undefined) => (kind === "BUILD" ? WEEK_QUESTIONS_BUILD : WEEK_QUESTIONS);

export const WEEK_QUESTIONS: Record<2 | 3 | 4, { title: string; question: string }> = {
  2: { title: "Week 2: Interrupt It", question: "Was that the real situation and the real feeling?" },
  3: { title: "Week 3: Replace It", question: "Is the new response working? Is the gap smaller?" },
  4: { title: "Week 4: Sustain It", question: "What keeps this going after day 30?" },
};
export const REAL_CHOICES = { YES: "Yes, that's it", CLOSE: "Close", NO: "No" } as const;
/** Week 2 of a "Build or do something" focus: is it moving? Stored the same way as REAL_CHOICES. */
export const MOVING_CHOICES = { YES: "Yes", CLOSE: "Starting to", NO: "Not yet" } as const;
export const WORKING_CHOICES = { YES: "Yes", PARTLY: "Partly", NOT_YET: "Not yet" } as const;
export const GAP_CHOICES = { SMALLER: "Smaller", SAME: "The same", BIGGER: "Bigger" } as const;

/** Lowercases the first letter, and drops a leading "When" and a final period, so answers read inside a sentence. */
function inner(s: string, drop: RegExp = /^$/) {
  const t = s.trim().replace(drop, "").replace(/[.!]+$/, "").trim();
  return t ? t[0].toLowerCase() + t.slice(1) : "";
}
const lower = (s: string) => inner(s);
const noWhen = (s: string) => inner(s, /^when\s+/i);
const noIWill = (s: string) => inner(s, /^(i will|i'll|i)\s+/i);

/**
 * "When [situation] and I feel [feeling], I will [new response]." For a "Build or do something" focus:
 * "By day 30, [what it looks like]. Each week I will [the weekly step], starting with [the first step]."
 */
export function buildPlan(a: { situation: string; feeling: string; newResponse: string; oldResponse?: string; kind?: string }) {
  if (a.kind === "BUILD") {
    const d = lower(a.situation), w = noIWill(a.newResponse), first = noIWill(a.oldResponse ?? "");
    if (!d || !w) return "";
    return `By day 30: ${d}. Each week I will ${w}${first ? `, starting with this: ${first}` : ""}.`;
  }
  const s = noWhen(a.situation), f = lower(a.feeling), r = noIWill(a.newResponse);
  if (!s || !r) return "";
  return `When ${s}${f ? ` and I feel ${f}` : ""}, I will ${r}.`;
}

/** The default message to the person who finds out: the situation and the new response only. */
export function shareMessage(a: { situation: string; newResponse: string; feeling?: string; oldResponse?: string; gap?: string; kind?: string; title?: string }, add: { feeling?: boolean; old?: boolean; gap?: boolean } = {}) {
  if (a.kind === "BUILD") {
    const d = lower(a.situation), w = noIWill(a.newResponse);
    const out = [`For the next 30 days I'm working on ${lower(a.title ?? "") || "something that matters to me"}. By day 30: ${d}. Each week I'll ${w}. Check on me.`];
    if (add.gap && a.gap) out.push(`What could get in the way: ${lower(a.gap)}.`);
    return out.join(" ");
  }
  const s = noWhen(a.situation), r = noIWill(a.newResponse);
  const lines = [`When ${s}, I'll ${r}. Check on me.`];
  if (add.feeling && a.feeling) lines.push(`In that moment I feel ${lower(a.feeling)}.`);
  if (add.old && a.oldResponse) lines.push(`What I usually do: ${lower(a.oldResponse)}.`);
  if (add.gap && a.gap) lines.push(`What makes it hard: ${lower(a.gap)}.`);
  return lines.join(" ");
}

export function menteeMessage(plan: string) {
  return `I'm working on something for the next 30 days: ${plan} Ask me how it's going.`;
}

export function weekMessage(week: 2 | 3 | 4, w: Record<string, string>, newResponse: string, kind?: string) {
  const r = noIWill(newResponse);
  if (kind === "BUILD" && week === 2) return `Week 2 of 30: ${w.real === "YES" ? "it's moving" : w.real === "CLOSE" ? "it's starting to move" : "still getting it moving"}. Each week I'm doing this: ${r}. Check on me.`;
  if (kind === "BUILD" && week === 3) return `Week 3 of 30: ${r}. Is it working? ${WORKING_CHOICES[w.working as keyof typeof WORKING_CHOICES] ?? "Getting there"}. What's in the way is ${(GAP_CHOICES[w.gap as keyof typeof GAP_CHOICES] ?? "about the same").toLowerCase()}. Check on me.`;
  if (week === 2) return `Week 2 of 30: ${w.real === "YES" ? "that was the real moment" : "I found the real moment"}. I'm practicing: ${r}. Check on me.`;
  if (week === 3) return `Week 3 of 30: ${r}. Is it working? ${WORKING_CHOICES[w.working as keyof typeof WORKING_CHOICES] ?? "Getting there"}. The hard part is ${(GAP_CHOICES[w.gap as keyof typeof GAP_CHOICES] ?? "about the same").toLowerCase()}. Check on me.`;
  return `Week 4 of 30. What keeps this going after day 30: ${lower(w.keep ?? "") || "still working that out"}. Thanks for checking on me.`;
}

export function dayThirtyMessage(statement: string, practiced: number) {
  return `${statement.trim()}\n\n30 days: I practiced ${practiced} of them. Thanks for checking on me.`;
}
