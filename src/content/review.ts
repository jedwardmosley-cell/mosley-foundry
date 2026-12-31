/**
 * CONTENT REVIEW: every set of wording the author has not approved yet, gathered in one place.
 * Clients never see Draft marks. The author sees them here, on the admin Content review page.
 * To approve a set, change its status constant in the file named under "Lives in" to "approved".
 */
import { WELCOME_STATUS, WELCOME_COPY, approvedEmail } from "./welcome";
import { CHAPTERS_STATUS, CHAPTER_PLAN, CHAPTER_PRICE, CHAPTER_WORDS } from "./chapters";
import { IDENTITY_EXAMPLES_STATUS, EXAMPLE_PEOPLE, IDENTITY_TESTS } from "./identityExamples";
import { WHO_I_AM_STATUS, ROLE_PICKS, KIND_NOTE, WHO_TITLE, WHO_INTRO, WHO_HEADINGS, WHO_NOT_DONE, FORGE_OPENING } from "./whoIAm";
import { FORGE_LINES_STATUS, FORGE_LINES, PRACTICE_STARTERS, PRACTICE_STARTERS_STATUS } from "./forgeLines";
import { LEVELS, IDENTITY_LEVELS, PICKS_STATUS, SITUATION_PICKS, BEHAVIOR_PICKS, QUALITY_PICKS, PERSONA_SITUATION_PICKS, CUE_PICKS, STANDARD_PICKS } from "./identity";
import { CYCLE_FOCUS, CHECKIN_TAGS, BLUEPRINT_PICKS, RELATIONSHIP_PURPOSE, FOCUS_IDEAS, FOCUS_IDEAS_STATUS, type OptionList } from "./options";
import { GUIDE_STATUS, CLIENT_GUIDE } from "./guide";
import { AGREED_STATUS, AGREED_WORDS } from "./agreed";
import { SAVED_STATUS, SAVED_WORDS } from "./saved";
import { THREE_NOTE_STATUS, THREE_NOTE_OPENING } from "./threeNote";
import { STOPPING_STATUS, STOPPING_WORDS, STOPPING_COMMON, STOPPING_PICKS } from "./stopping";
import { ROUTINE_RECORD_STATUS, ROUTINE_ANSWERS, RECORD_WORDS } from "./routineRecord";
import { SEGMENTS, NIRS_WEEKS, DAY30_DECISIONS, SEASON_DECISIONS } from "./program";
import { todayHeadline } from "@/lib/todayHeadline";
import { FEEDBACK_STATUS, FEEDBACK_SOURCES, FEEDBACK_COPY } from "./feedback";
import { POSITIONS, PROOF_QUESTION, EVIDENCE_NOTE_FALLBACK, PARTNER_WORDS, partnerQuestion, partnerMessageWritten } from "@/lib/distance";
import { MEMBERSHIP_STATUS, MEMBERSHIP_WORDS, PLANS, TRIAL_EMAILS } from "./membership";
import { LEGAL_STATUS, PRIVACY_INTRO, PRIVACY, TERMS_INTRO, TERMS, LEGAL_LINKS, DELETE_ACCOUNT } from "./legal";
import { WEEK_ONE_STATUS, SETUP_STEPS, PLAN_STEPS, OPPORTUNITY_IS, WEEK_QUESTIONS_PLAN, WHO_FINDS_OUT, WEEK_QUESTIONS, AI_FEELING_NOTE, buildPlan, shareMessage, menteeMessage, weekMessage, dayThirtyMessage } from "./weekOne";

export type ReviewGroup = { label: string; items: string[] };
export type ReviewSet = { key: string; title: string; where: string; file: string; draft: boolean; groups: ReviewGroup[] };

const PILLAR_NAME: Record<string, string> = { F: "Future Focused", O: "Outcome Aware", R: "Reason Rooted", G: "Growth Oriented", E: "Emotionally Anchored" };
const PATHWAY_NAME: Record<string, string> = { PERSONAL: "Personal Leadership", LEADING_OTHERS: "Leading Others", ENTREPRENEURIAL: "Entrepreneurial Leadership" };
const lists = (r: Record<string, OptionList>, name: (k: string) => string = (k) => k) =>
  Object.entries(r).map(([k, v]) => ({ label: name(k), items: v.options }));
const anyDraft = (r: Record<string, OptionList>) => Object.values(r).some((v) => v.status === "draft");

export function reviewSets(): ReviewSet[] {
  return [
    {
      key: "welcome", title: "Welcome screen, welcome video page and the approval email", where: "First screen after sign-in, More, Guide, and the email when a sign-up is approved", file: "src/content/welcome.ts", draft: WELCOME_STATUS === "draft",
      groups: [
        { label: "First screen", items: [WELCOME_COPY.title("Dana"), WELCOME_COPY.intro, WELCOME_COPY.guideLine] },
        { label: "Welcome video page", items: [WELCOME_COPY.pageTitle, WELCOME_COPY.pageIntro] },
        { label: "Approval email", items: (() => { const e = approvedEmail("Dana", "https://app.example"); return [e.subject, ...e.text.split("\n").filter(Boolean)]; })() },
      ],
    },
    {
      key: "chapters", title: "Chapter by chapter: chapters 1 to 8, one a week", where: "Today after day 30, the Chapter by chapter page, My week, a cohort's page, the coach's view", file: "src/content/chapters.ts", draft: CHAPTERS_STATUS === "draft",
      groups: [
        { label: "The eight chapters, their themes and where each lives in the app", items: CHAPTER_PLAN.map((c) => `${c.n}. ${c.title}: ${c.theme}. ${c.home ? `Lives in ${c.home.name}.` : "No place in the app."}`) },
        { label: "Unlock in the app, for people without the book (Stripe, paid once)", items: [`${CHAPTER_PRICE.label}, one time. Opens each chapter's opening, its four lessons and Refuel, with the questions and the Road Test. The Ed and Jay story stays in the book.`] },
        { label: "Words on screen", items: Object.values(CHAPTER_WORDS).map((w) => (typeof w === "function" ? (w as (...a: unknown[]) => string)(3, "Monday, December 21") : w)) },
      ],
    },
    {
      key: "distance", title: "Where I am: the questions", where: "Where I am", file: "src/lib/distance.ts", draft: false,
      groups: [
        { label: "The five answers", items: [...POSITIONS] },
        { label: "A real moment: one question per rule", items: Object.entries(PROOF_QUESTION).map(([k, q]) => `${k}: ${q}`) },
        { label: "Note when a close answer has no real moment (used when the AI isn't)", items: [EVIDENCE_NOTE_FALLBACK] },
        { label: "Partner view", items: [partnerQuestion("[Name]"), PARTNER_WORDS.join(", "), partnerMessageWritten("[Name]", "[Partner]", "[link]")] },
      ],
    },
    {
      key: "who", title: "Who I am: seats, kinds of change and the FORGE opening", where: "Who I am, steps 1 to 3", file: "src/content/whoIAm.ts", draft: WHO_I_AM_STATUS === "draft",
      groups: [
        ...Object.entries(ROLE_PICKS).map(([k, v]) => ({ label: `Role picks, ${PATHWAY_NAME[k]}`, items: v })),
        { label: "Kinds of change", items: IDENTITY_LEVELS.map((k) => `${LEVELS[k].name}: ${LEVELS[k].line}`) },
        { label: "Note under the kinds", items: [KIND_NOTE] },
        { label: "Page title and intro", items: [WHO_TITLE, WHO_INTRO] },
        { label: "Headings", items: Object.values(WHO_HEADINGS) },
        { label: "On a folded part with no answer yet (draft)", items: [WHO_NOT_DONE] },
        { label: "FORGE opening", items: [FORGE_OPENING.line, ...FORGE_OPENING.about, FORGE_OPENING.why, ...FORGE_OPENING.model, FORGE_OPENING.order.lead, ...FORGE_OPENING.order.steps.map((x) => `${x.name} ${x.text}`), FORGE_OPENING.research.lead, ...FORGE_OPENING.research.items.map((x) => `${x.name} ${x.text}`), FORGE_OPENING.checksIntro, FORGE_OPENING.checksExample, FORGE_OPENING.next] },
      ],
    },
    {
      key: "lines", title: "The five FORGE questions", where: "Who I am, Where I am", file: "src/content/forgeLines.ts", draft: FORGE_LINES_STATUS === "draft",
      groups: FORGE_LINES.map((l) => ({ label: `${l.pillar}: ${l.label}`, items: [l.question, `What it is about: ${l.shapes}`, `Hint: ${l.hint}`] })),
    },
    {
      key: "examples", title: "Identity examples", where: "Who I am, under each question", file: "src/content/identityExamples.ts", draft: IDENTITY_EXAMPLES_STATUS === "draft",
      groups: [
        { label: "The four tests", items: IDENTITY_TESTS },
        ...EXAMPLE_PEOPLE.map((p) => ({ label: `${p.who}, ${LEVELS[p.level].name.toLowerCase()}`, items: [p.claim, ...FORGE_LINES.map((l) => `${l.pillar}: ${p.lines[l.field]}`), `My statement: ${p.statement}`] })),
      ],
    },
    {
      key: "picks", title: "Identity quick picks", where: "Who I am and My system", file: "src/content/identity.ts", draft: PICKS_STATUS === "draft",
      groups: [
        ...Object.entries(SITUATION_PICKS).map(([k, v]) => ({ label: `Situation, ${PATHWAY_NAME[k]}`, items: v })),
        ...Object.entries(BEHAVIOR_PICKS).map(([k, v]) => ({ label: `Behavior, ${PATHWAY_NAME[k]}`, items: v })),
        { label: "Performance identity: qualities", items: QUALITY_PICKS },
        { label: "Performance identity: situations", items: PERSONA_SITUATION_PICKS },
        { label: "Performance identity: cues", items: CUE_PICKS },
        { label: "Performance identity: standards", items: STANDARD_PICKS },
      ],
    },
    { key: "focusSeat", title: "Development opportunity ideas, by seat", where: "My development opportunity, choosing a development opportunity", file: "src/content/options.ts", draft: FOCUS_IDEAS_STATUS === "draft", groups: Object.entries(FOCUS_IDEAS).map(([k, v]) => ({ label: k, items: v })) },
    { key: "focus", title: "Development opportunity ideas", where: "30 days, start a cycle", file: "src/content/options.ts", draft: anyDraft(CYCLE_FOCUS), groups: lists(CYCLE_FOCUS, (k) => PILLAR_NAME[k]) },
    {
      key: "starters", title: "Practice starters", where: "My system, routines", file: "src/content/forgeLines.ts", draft: PRACTICE_STARTERS_STATUS === "draft",
      groups: Object.entries(PRACTICE_STARTERS).flatMap(([k, v]) => Object.entries(v).map(([p, items]) => ({ label: `${PILLAR_NAME[k]}, ${PATHWAY_NAME[p]}`, items }))),
    },
    { key: "blueprint", title: "My system picks", where: "My system, add to an area", file: "src/content/options.ts", draft: anyDraft(BLUEPRINT_PICKS), groups: lists(BLUEPRINT_PICKS) },
    { key: "people", title: "Relationship purposes", where: "People", file: "src/content/options.ts", draft: anyDraft(RELATIONSHIP_PURPOSE), groups: lists(RELATIONSHIP_PURPOSE) },
    { key: "tags", title: "Check-in tags", where: "Today, add detail", file: "src/content/options.ts", draft: CHECKIN_TAGS.status === "draft", groups: [{ label: "Where?", items: CHECKIN_TAGS.options }] },
    {
      key: "stopping", title: "What I'm stopping (Both Hands) and What I'm fasting from (Renewal)", where: "My system, Today, My week, Sharing, the coach's client page", file: "src/content/stopping.ts", draft: STOPPING_STATUS === "draft",
      groups: [
        ...(["BOTH_HANDS", "RENEWAL"] as const).map((k) => ({ label: k === "RENEWAL" ? "The Road to Renewal" : "Both Hands on the Wheel", items: Object.values(STOPPING_WORDS[k]).filter(Boolean) })),
        { label: "Both editions", items: Object.values(STOPPING_COMMON) },
        { label: "Quick picks", items: STOPPING_PICKS },
      ],
    },
    {
      key: "threeNote", title: "Where I am: the note about the middle answer", where: "Where I am, above the Start button", file: "src/content/threeNote.ts", draft: THREE_NOTE_STATUS === "draft",
      groups: [{ label: "Where the source text says \"A score of 3\", the app says", items: [THREE_NOTE_OPENING] }],
    },
    {
      key: "saved", title: "After a save: what the button and My week say", where: "Every save button, and the top of My week", file: "src/content/saved.ts", draft: SAVED_STATUS === "draft",
      groups: [{ label: "Wording", items: Object.values(SAVED_WORDS) }],
    },
    {
      key: "routineRecord", title: "Routines: the day's answer and the week's record", where: "Today (routine cards), My week, and the coach's client page", file: "src/content/routineRecord.ts", draft: ROUTINE_RECORD_STATUS === "draft",
      groups: [
        { label: "The two answers (approved by the author)", items: Object.values(ROUTINE_ANSWERS) },
        { label: "The week's record", items: [RECORD_WORDS.heading, RECORD_WORDS.intro, RECORD_WORDS.opportunity, RECORD_WORDS.people, RECORD_WORDS.noPeople, RECORD_WORDS.blank, `Example: ${ROUTINE_ANSWERS.did} Mon, Tue. ${ROUTINE_ANSWERS.didnt} Wed. ${RECORD_WORDS.blank} Thu.`, `For the coach: ${RECORD_WORDS.coachHeading}`] },
      ],
    },
    {
      key: "agreed", title: "You agreed: marking coach commitments done", where: "Today (From your coach), Coaching, and the coach's client page", file: "src/content/agreed.ts", draft: AGREED_STATUS === "draft",
      groups: [{ label: "Wording", items: [AGREED_WORDS.done, `${AGREED_WORDS.doneOn} (date)`, AGREED_WORDS.undo, `(First name) ${AGREED_WORDS.coachSees} (date).`] }],
    },
    {
      key: "feedback", title: "My feedback", where: "Where I am, My feedback", file: "src/content/feedback.ts", draft: FEEDBACK_STATUS === "draft",
      groups: [{ label: "Sources", items: Object.values(FEEDBACK_SOURCES) }, { label: "Wording", items: Object.values(FEEDBACK_COPY) }],
    },
    {
      key: "weekone", title: "30 days: week 1 setup and who knows your plan", where: "30 days, week 1 setup, the weekly reflection and day 30", file: "src/content/weekOne.ts", draft: WEEK_ONE_STATUS === "draft",
      groups: [
        { label: "The earlier five questions (for opportunities already started with them)", items: SETUP_STEPS.map((x) => `${x.label}: ${x.question} ${x.hint}`) },
        { label: "Said upfront: what a development opportunity is", items: [OPPORTUNITY_IS.line, OPPORTUNITY_IS.how, `"${OPPORTUNITY_IS.example.from}" becomes "${OPPORTUNITY_IS.example.to}."`] },
        { label: "The four questions, for any development opportunity", items: PLAN_STEPS.map((x) => `${x.label}: ${x.question} ${x.hint}`) },
        { label: "Help me with this, on the feeling", items: [AI_FEELING_NOTE] },
        { label: "Who knows your plan?", items: [WHO_FINDS_OUT.title, WHO_FINDS_OUT.hint, `When My people is empty: ${WHO_FINDS_OUT.empty} ${WHO_FINDS_OUT.emptyHint}`] },
        { label: "Weeks 2 to 4", items: Object.values(WEEK_QUESTIONS).map((w) => `${w.title}: ${w.question}`) },
        { label: "Weeks 2 to 4", items: Object.values(WEEK_QUESTIONS_PLAN).map((w) => `${w.title}: ${w.question}`) },
        { label: "Messages, with an example", items: [
          buildPlan({ situation: "When someone pushes back on my decision in a meeting", feeling: "Heat in my chest", newResponse: "Pause and ask one question before I answer" }),
          shareMessage({ situation: "When someone pushes back on my decision in a meeting", newResponse: "Pause and ask one question before I answer" }),
          menteeMessage("When someone pushes back on my decision, I will pause and ask one question first."),
          weekMessage(2, { real: "YES" }, "Pause and ask one question before I answer"),
          weekMessage(3, { working: "PARTLY", gap: "SMALLER" }, "Pause and ask one question before I answer"),
          weekMessage(4, { keep: "A sticky note on my laptop" }, ""),
          dayThirtyMessage("I am a manager my team trusts with bad news.", 24),
        ] },
      ],
    },
    {
      key: "today", title: "Dashboard headlines", where: "Today, top card", file: "src/lib/todayHeadline.ts", draft: true,
      groups: [{
        label: "Written by rule, with no counts or praise",
        items: [
          todayHeadline({ cycle: false, finished: false, day: 0 }),
          todayHeadline({ cycle: true, finished: true, day: 30 }),
          todayHeadline({ cycle: true, finished: false, day: 12 }),
        ].map((h) => `${h.label}. ${h.title} ${h.line}`),
      }],
    },
    {
      key: "weeks", title: "30-day week descriptions", where: "30 days", file: "src/content/program.ts", draft: NIRS_WEEKS.some((w) => w.status !== "source"),
      groups: [{ label: "Set it up, Get it going, Clear the way, Make it last", items: NIRS_WEEKS.map((w) => `Week ${w.week}, ${w.phase}: ${w.work}`) }],
    },
    {
      key: "season", title: "Season and day 30 choices", where: "30 days and Seasons", file: "src/content/program.ts", draft: true,
      groups: [{ label: "Day 30", items: Object.values(DAY30_DECISIONS) }, { label: "Season review", items: Object.values(SEASON_DECISIONS) }],
    },
    {
      key: "segments", title: "Leading Others segment practices", where: "Pathway segments", file: "src/content/program.ts", draft: SEGMENTS.some((s) => s.practice.status === "draft"),
      groups: SEGMENTS.map((s) => ({ label: `Segment ${s.key}: ${s.title}`, items: [s.practice.text] })),
    },
    {
      key: "membership", title: "Membership and the free 30 days", where: "Membership page, the line at the top of every page near the end, Settings, More, and two emails", file: "src/content/membership.ts", draft: MEMBERSHIP_STATUS === "draft",
      groups: [
        { label: "Prices", items: Object.values(PLANS).map((p) => `${p.label}: ${p.price} ${p.every}. ${p.renews}`) },
        { label: "Membership page", items: [MEMBERSHIP_WORDS.intro, ...MEMBERSHIP_WORDS.includes, MEMBERSHIP_WORDS.yearlyNote, MEMBERSHIP_WORDS.cancelNote, MEMBERSHIP_WORDS.checkoutNote] },
        { label: "Where you are", items: [MEMBERSHIP_WORDS.trial("January 30, 2027"), MEMBERSHIP_WORDS.trialSoon("January 30, 2027"), MEMBERSHIP_WORDS.locked, MEMBERSHIP_WORDS.lockedAction, MEMBERSHIP_WORDS.member("monthly", "February 28, 2027"), MEMBERSHIP_WORDS.memberEnding("February 28, 2027"), MEMBERSHIP_WORDS.pastDue, MEMBERSHIP_WORDS.sponsored] },
        { label: "Top of every page, near the end and after", items: [MEMBERSHIP_WORDS.bannerSoon("January 30"), MEMBERSHIP_WORDS.lockedShort] },
        { label: "Notices", items: [MEMBERSHIP_WORDS.welcome, MEMBERSHIP_WORDS.cancelled, MEMBERSHIP_WORDS.resumed, MEMBERSHIP_WORDS.paying, MEMBERSHIP_WORDS.checkoutCancelled, MEMBERSHIP_WORDS.cardOff] },
        { label: "Emails", items: [TRIAL_EMAILS.ending("Dana", "Saturday, January 30", "https://example.app"), TRIAL_EMAILS.ended("Dana", "https://example.app")].map((e) => `${e.subject}: ${e.text}`) },
      ],
    },
    {
      key: "legal", title: "Privacy policy, terms and Delete my account", where: "/privacy and /terms (public), sign-up, sign-in pages, More, Settings, Help me with this", file: "src/content/legal.ts", draft: LEGAL_STATUS === "draft",
      groups: [
        { label: "Privacy policy", items: [PRIVACY_INTRO, ...PRIVACY.map((x) => `${x.heading}: ${x.paragraphs.join(" ")}`)] },
        { label: "Terms", items: [TERMS_INTRO, ...TERMS.map((x) => `${x.heading}: ${x.paragraphs.join(" ")}`)] },
        { label: "Under Create account", items: [`${LEGAL_LINKS.agree} ${LEGAL_LINKS.terms} ${LEGAL_LINKS.and} ${LEGAL_LINKS.privacy}.`, `${LEGAL_LINKS.contact} mosleyfoundry.com.`] },
        { label: "Delete my account", items: Object.values(DELETE_ACCOUNT) },
      ],
    },
    {
      key: "guide", title: "Client guide", where: "Guide", file: "src/content/guide.ts", draft: GUIDE_STATUS === "draft",
      groups: CLIENT_GUIDE.map((g) => ({ label: g.title, items: [g.intro ?? "", ...g.steps, g.note ?? ""].filter(Boolean) })),
    },
  ];
}
