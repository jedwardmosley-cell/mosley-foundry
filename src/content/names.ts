/**
 * The app's names. Plain names lead, so nobody needs the book to know what a section does.
 * The book's chapter name sits underneath as a subtitle (`book`), so the app still reads like the book.
 */
export const NAMES = {
  plan: { name: "My plan", book: "", plain: "Everything on one page: who I am, where I am, what I'm working on, my system and my progress" },
  dashboard: { name: "Today", book: "The Dashboard", plain: "Today's check-in" },
  seat: { name: "Who I am", book: "The Driver's Seat", plain: "My seat, my five FORGE statements and My statement" },
  rules: { name: "Where I am", book: "The Rules of the Road", plain: "Where I am today on the five rules" },
  windshield: { name: "My development opportunity", book: "The Windshield", plain: "The one thing I'm doing differently for the next 30 days", label: "My development opportunity" },
  controls: { name: "My system", book: "The Vehicle Controls and The Center Council", plain: "My routines and my council: the structure around me" },
  routines: { name: "My routines", book: "The Vehicle Controls", plain: "The fixed things: what I do on a schedule, so I don't decide each time" },
  council: { name: "My council", book: "The Center Council", plain: "The people who keep me centered" },
  mirrors: { name: "My week", book: "The Mirrors", plain: "Look back at the week and plan the next one" },
  alignment: { name: "Day 30", book: "Wheel Alignment", plain: "Decide what comes next" },
  kickoff: { name: "Getting started", book: "Getting in the Driver's Seat", plain: "Setting up, four steps" },
  tone: { name: "Set the Tone", book: "", plain: "How you talk to yourself and to others" },
  glovebox: { name: "The Glove Box", book: "", plain: "Your power statements, kept within reach" },
} as const;

/**
 * The two terms the author may still change. Change them here and every screen follows.
 * `opportunity` reads inside a sentence ("your development opportunity"); `Opportunity` starts one.
 */
export const TERMS = {
  plan: NAMES.plan.name,
  opportunity: "development opportunity",
  Opportunity: "Development opportunity",
} as const;
