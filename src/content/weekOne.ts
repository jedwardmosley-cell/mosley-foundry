/**
 * WEEK 1 SETUP: the plan for a development opportunity. One question per screen, then the plan,
 * then "Who knows your plan?". Weeks 2 to 4 come back to the same answers. Build-team wording from the
 * author's brief: DRAFT FOR AUTHOR REVIEW.
 *
 * Every new opportunity uses PLAN_STEPS: four questions that fit any opportunity, whether it is something
 * to build or a moment to handle differently. SETUP_STEPS are the earlier five questions, kept so
 * opportunities started with them finish the way they began.
 */
export const WEEK_ONE_STATUS: "draft" | "approved" = "draft";

export type SetupField = "situation" | "feeling" | "oldResponse" | "newResponse" | "gap" | "ifThen";

export const SETUP_STEPS: { field: SetupField; label: string; question: string; hint: string; show?: "E" | "G" | "five"; placeholder: string }[] = [
  { field: "situation", label: "The situation", question: "When does this happen?", hint: "Name the moment as plainly as you can: where you are, who's there, what just happened.", placeholder: "When someone pushes back on my decision in a meeting" },
  { field: "feeling", label: "The feeling (E)", question: "What do you feel in that moment?", hint: "Whatever words fit. There is no right answer.", show: "E", placeholder: "Heat in my chest. Like I'm being tested." },
  { field: "oldResponse", label: "The old response", question: "What do you usually do?", hint: "The thing the old you does on autopilot. No judgment here. Just name it.", placeholder: "I defend the decision right away." },
  { field: "newResponse", label: "The new response", question: "What does the person you're becoming do instead?", hint: "One thing you could do in that moment.", show: "five", placeholder: "Pause, take one breath, and ask one question before I answer." },
  { field: "gap", label: "The gap (G)", question: "What makes the new response hard?", hint: "What do you need to learn or let go of?", show: "G", placeholder: "Letting go of needing to have the answer already." },
];

/**
 * The four questions, for any development opportunity. Stored on the cycle: day 30 in `situation`,
 * what I'll do in `newResponse`, what gets in the way in `gap`, and what I'll do then in `ifThen`.
 * A cycle that uses them has kind "BUILD".
 */
export type FocusKind = "RESPOND" | "BUILD";
export const PLAN_KIND: FocusKind = "BUILD";
export const PLAN_STEPS: typeof SETUP_STEPS = [
  { field: "situation", label: "Day 30", question: "What does it look like at day 30?", hint: "Picture it done, or well under way. What's different? What would someone close to you see?", placeholder: "Dinner at home four nights a week, phones in the basket." },
  { field: "newResponse", label: "What I'll do", question: "What will you do differently, and when?", hint: "This is the behavior you'll practice, and what your daily check-in asks about. One thing you can do again and again until day 30. Give it a day and a time.", show: "five", placeholder: "Block four evenings on my calendar every Sunday night, and leave by 5:30 on those days." },
  { field: "gap", label: "In the way", question: "What usually gets in the way?", hint: "A habit, a feeling, a person, your calendar. Name it now, so it doesn't surprise you.", show: "G", placeholder: "Late calls that I say yes to without thinking." },
  { field: "ifThen", label: "When that happens", question: "When that happens, what will you do?", hint: "One thing you can do in that moment. Decide it now, while it's easy.", show: "E", placeholder: "Say \"I'll call you first thing tomorrow\" and go home." },
];
export const isPlan = (kind: string | null | undefined) => kind === "BUILD";
export const stepsFor = (kind: string | null | undefined) => (isPlan(kind) ? PLAN_STEPS : SETUP_STEPS);

/**
 * Said upfront, wherever an opportunity is chosen: the 30 days work through behavior.
 * An opportunity is the outcome; what gets practiced and checked every day is something done differently.
 */
export const OPPORTUNITY_IS = {
  line: "A development opportunity is something you'll do differently, on purpose, for 30 days.",
  how: "Name what you want here. The next questions turn it into one behavior you practice and check in on every day.",
  example: { from: "More time with my kids", to: "Home by 5:30 four nights a week, phones in the basket" },
};

export const FIRST_GUESS = "First guess";
export const AI_FEELING_NOTE = "Help me with this offers words you might use. It never names the feeling for you.";
export const WHO_FINDS_OUT = {
  title: "Who knows your plan?",
  hint: "Pick at least one person. They know what you said you'd do, check on you, tell you the truth and notice the wins. Setup is done when someone knows.",
  empty: "Who knows what you said you'd do, and checks on you?",
  emptyHint: "No one is in My people yet. Add one person now. They don't need the app. You'll send them your plan by text or email.",
};
/** The roles that can be the one who knows your plan. */
export const FINDS_OUT_ROLES = ["ACCOUNTABILITY_PARTNER", "MENTOR", "COACH", "GROUP"] as const;
export const MENTEE_ROLES = ["MENTEE", "DIRECT_REPORT"] as const;

/** The weekly look back. Week names fit any opportunity. */
export const WEEK_QUESTIONS_PLAN: Record<2 | 3 | 4, { title: string; question: string }> = {
  2: { title: "Week 2: Get it going", question: "Is it happening? Are you doing what you said?" },
  3: { title: "Week 3: Clear the way", question: "Is it working? Is what gets in the way smaller?" },
  4: { title: "Week 4: Make it last", question: "What keeps this going after day 30?" },
};
/** For opportunities started with the earlier five questions. */
export const WEEK_QUESTIONS: Record<2 | 3 | 4, { title: string; question: string }> = {
  2: { title: "Week 2: Get it going", question: "Was that the real situation and the real feeling?" },
  3: { title: "Week 3: Clear the way", question: "Is the new response working? Is the gap smaller?" },
  4: { title: "Week 4: Make it last", question: "What keeps this going after day 30?" },
};
export const weekQuestionsFor = (kind: string | null | undefined) => (isPlan(kind) ? WEEK_QUESTIONS_PLAN : WEEK_QUESTIONS);
export const REAL_CHOICES = { YES: "Yes, that's it", CLOSE: "Close", NO: "No" } as const;
/** Week 2: is it happening? Stored the same way as REAL_CHOICES. */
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
 * The plan in a few sentences: "By day 30: [what it looks like]. I will [what I'll do]. What gets in the way:
 * [it]. When that happens, I will [what I'll do then]." For the earlier five questions:
 * "When [situation] and I feel [feeling], I will [new response]."
 */
export function buildPlan(a: { situation: string; feeling: string; newResponse: string; oldResponse?: string; gap?: string; ifThen?: string; kind?: string }) {
  if (isPlan(a.kind)) {
    const d = lower(a.situation), w = noIWill(a.newResponse), o = lower(a.gap ?? ""), t = noIWill(a.ifThen ?? "");
    if (!d || !w) return "";
    return `By day 30: ${d}. I will ${w}.${o && t ? ` What gets in the way: ${o}. When that happens, I will ${t}.` : ""}`;
  }
  const s = noWhen(a.situation), f = lower(a.feeling), r = noIWill(a.newResponse);
  if (!s || !r) return "";
  return `When ${s}${f ? ` and I feel ${f}` : ""}, I will ${r}.`;
}

/** The default message to the person who knows your plan: what I'm working on and what I'll do. The rest is the client's choice. */
export function shareMessage(a: { situation: string; newResponse: string; feeling?: string; oldResponse?: string; gap?: string; ifThen?: string; kind?: string; title?: string }, add: { feeling?: boolean; old?: boolean; gap?: boolean } = {}) {
  if (isPlan(a.kind)) {
    const d = lower(a.situation), w = noIWill(a.newResponse), t = noIWill(a.ifThen ?? "");
    const out = [`For the next 30 days I'm working on this: ${lower(a.title ?? "") || "something that matters to me"}. By day 30: ${d}. I'll ${w}. Check on me.`];
    if (add.gap && a.gap) out.push(`What gets in the way: ${lower(a.gap)}.${t ? ` When that happens, I'll ${t}.` : ""}`);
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
  if (isPlan(kind) && week === 2) return `Week 2 of 30: ${w.real === "YES" ? "it's happening" : w.real === "CLOSE" ? "it's starting to happen" : "still getting it going"}. What I said I'd do: ${r}. Check on me.`;
  if (isPlan(kind) && week === 3) return `Week 3 of 30: ${r}. Is it working? ${WORKING_CHOICES[w.working as keyof typeof WORKING_CHOICES] ?? "Getting there"}. What's in the way is ${(GAP_CHOICES[w.gap as keyof typeof GAP_CHOICES] ?? "about the same").toLowerCase()}. Check on me.`;
  if (week === 2) return `Week 2 of 30: ${w.real === "YES" ? "that was the real moment" : "I found the real moment"}. I'm practicing: ${r}. Check on me.`;
  if (week === 3) return `Week 3 of 30: ${r}. Is it working? ${WORKING_CHOICES[w.working as keyof typeof WORKING_CHOICES] ?? "Getting there"}. The hard part is ${(GAP_CHOICES[w.gap as keyof typeof GAP_CHOICES] ?? "about the same").toLowerCase()}. Check on me.`;
  return `Week 4 of 30. What keeps this going after day 30: ${lower(w.keep ?? "") || "still working that out"}. Thanks for checking on me.`;
}

export function dayThirtyMessage(statement: string, practiced: number) {
  return `${statement.trim()}\n\n30 days: I practiced ${practiced} of them. Thanks for checking on me.`;
}

/**
 * A prompt the client can paste into the AI tool they already use, so it keeps them on their plan between
 * check-ins and sends them back to the app to record what happened. Built only from what they wrote.
 * It leaves out other people's names. DRAFT FOR AUTHOR REVIEW.
 */
export function aiPrompt(a: { app: string; url: string; role?: string; statement: string; lines: string[]; title: string; day30: string; action: string; obstacle: string; ifThen: string; plan: string }) {
  const out = [
    `I'm using ${a.app}, a coaching app, to work a 30-day plan. Help me stay on it. Here is my plan, in my words.`,
    "",
    `WHO I AM${a.role ? ` (as ${a.role})` : ""}:`,
    a.statement,
    ...(a.lines.length ? ["", "MY FIVE LINES:", ...a.lines.map((l) => `- ${l}`)] : []),
    "",
    "WHAT I'M WORKING ON FOR 30 DAYS:",
    a.title,
    ...(a.day30 ? [`At day 30: ${a.day30}`] : []),
    ...(a.action ? [`What I'll do: ${a.action}`] : []),
    ...(a.obstacle ? [`What gets in the way: ${a.obstacle}`] : []),
    ...(a.ifThen ? [`When that happens, I will: ${a.ifThen}`] : []),
    ...(!a.day30 && a.plan ? [`My plan: ${a.plan}`] : []),
    "",
    "HOW TO HELP ME:",
    "- When I bring you a decision, a hard day or an excuse, measure it against who I said I am and what I said I'd do. Use my words.",
    "- Ask me one question at a time. Start with: did you do it today?",
    "- When what gets in the way shows up, remind me what I said I'd do then.",
    "- Don't rewrite my statement or my plan, and don't add new goals. If I want to change them, tell me to change them in the app.",
    `- You don't keep my record. The app does. End each conversation by sending me back to ${a.app} to check in for the day, and once a week to do my look back: ${a.url}`,
    "- One person knows my plan and checks on me. Remind me to tell them the wins as well as the misses, and if I've gone quiet for a few days, tell me to contact them.",
  ];
  return out.join("\n");
}
