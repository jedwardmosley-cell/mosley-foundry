/**
 * Chapter by chapter: chapters 1 to 8 of the book, one a week, in the book's order.
 * The app already teaches chapters 9 (FORGE) and 10 (Discipline by Design); this walks through the other eight.
 * It opens after the first 30 days, or when a cohort starts it for the group. It needs the book.
 *
 * The chapter's own words (its Reflect questions and Road Test) come from the book at runtime and are never in the code.
 * DRAFT FOR AUTHOR REVIEW: the wording below. The themes are the ones on the website.
 */
export const CHAPTERS_STATUS: "draft" | "source" = "draft";

/** How many chapters the path walks through. */
export const CHAPTER_COUNT = 8;

/**
 * Each chapter: the title used when the book isn't installed, its theme, and where it lives in the app.
 * A chapter with no home in the app has none: it is not given a screen it doesn't fit.
 */
export const CHAPTER_PLAN: { n: number; title: string; theme: string; home: { href: string; name: string } | null }[] = [
  { n: 1, title: "The Driver's Seat", theme: "Ownership and responsibility", home: { href: "/identity", name: "Who I am" } },
  { n: 2, title: "The Vehicle Controls", theme: "Agency and discipline", home: { href: "/road", name: "My system" } },
  { n: 3, title: "The Dashboard", theme: "Pace and energy", home: { href: "/dashboard", name: "Today" } },
  { n: 4, title: "The Center Console", theme: "Mindset and tone setting", home: { href: "/tone", name: "Set the Tone" } },
  { n: 5, title: "Wheel Alignment", theme: "Balance and recalibration", home: { href: "/cycle", name: "Day 30" } },
  { n: 6, title: "Vehicle Type", theme: "Self-awareness", home: null },
  { n: 7, title: "The Windshield", theme: "Vision and belief", home: { href: "/focus", name: "My development opportunity" } },
  { n: 8, title: "The Mirrors", theme: "Reflection and learning", home: { href: "/reflect", name: "My week" } },
];

/** The one-time price to unlock the chapters in the app, for people without the book. The author set $12.99. */
export const CHAPTER_PRICE = { cents: 1299, label: "$12.99", product: "Both Hands on the Wheel: Chapter by chapter" };

export const CHAPTER_WORDS = {
  name: "Chapter by chapter",
  intro: "The whole book, one chapter a week for eight weeks. Read the chapter, sit with its questions, and try its Road Test. On the weekend, My week asks how it went.",
  offerTitle: "Your next eight weeks: the whole book, one chapter a week.",
  offerLine: "Read a chapter each week, sit with its questions, and try its Road Test. Use your copy of the book, or unlock the chapters here in the app.",
  startMonday: "Start Monday",
  startToday: "Start today",
  later: "Not now",
  laterNote: "Chapter by chapter is here whenever you're ready.",
  getBook: "Get the book",
  week: (n: number) => `Week ${n} of ${CHAPTER_COUNT}`,
  reflect: "Questions to sit with",
  roadTest: "This week's Road Test",
  home: "Where it lives in the app",
  lookBack: "How did this week's Road Test go?",
  lookBackHint: "In your own words: what you tried, what happened, what you noticed.",
  lookBackSave: "Save",
  lookedBack: "Your look back",
  waiting: "Read the chapter, try the Road Test, then look back on it in My week.",
  opensOn: (n: number, when: string) => `Chapter ${n} opens ${when}.`,
  notOpen: "Opens later",
  thisWeek: "This week",
  done: "Looked back",
  allDone: "You've worked through all eight chapters.",
  stop: "Stop Chapter by chapter",
  stopped: "Chapter by chapter is stopped. Your look backs are kept.",
  restart: "Pick up again Monday",
  missing: "The book's chapters aren't on this server yet, so Chapter by chapter can't open.",
  unlock: "Unlock in the app, $12.99",
  unlockLine: "No book with you? Unlock the chapters here for $12.99, paid once. Each week's chapter opens in the app: the opening, the four lessons, Refuel, the questions and the Road Test.",
  unlocked: "Unlocked. Each week's chapter opens here in the app.",
  payPending: "Stripe hasn't confirmed the payment yet. Give it a minute and open this page again.",
  payCancelled: "No payment was made.",
  payOff: "Unlocking in the app isn't set up yet.",
  opening: "The opening",
  refuel: "Refuel",
  cohortStarted: "Your group started Chapter by chapter together.",
};
