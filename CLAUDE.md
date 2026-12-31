# Both Hands on the Wheel

A coaching app by Mosley Foundry, built on the author's book (FORGE plus Discipline by Design).
A faith edition, The Road to Renewal, runs on the same code with different names and colors.

Read this before changing anything. It records what the author has decided.

## How the author works

- **Merge only when the author says "Merge".** Open a pull request, report, and wait.
- **No one-off patches.** The author asked for cohesive changes. If a request touches a term or a
  pattern used across the app, change it everywhere in one pass, or ask first.
- **Report in plain language.** The author reads on a phone and is not a developer. Lead with what
  changed for the person using the app. Say what was tested and what was not.
- **Wording the build team writes is a draft.** Mark it as a draft in Content review
  (`src/content/review.ts`) and say so in the report. The author approves wording.
- **Never ask for tokens or passwords in chat.** Never lose client data. Schema changes must be additive.

## Writing rules (checked by `tests/style.test.ts`)

- **No em dashes, anywhere.** Not in the app, not in replies, not in commit messages.
- **Banned words:** steady, drift, rhythm, navigate, resonate, lean into, under pressure, accumulate,
  compound, holds, held, actually, honestly, genuinely, nobody, everybody.
- **No "X, not Y" contrasts.** Write two sentences.
- **Statements are claimed as true today, never wished for.** No "want to", "will", "someday",
  "becoming", "hope", "trying to". See `ASPIRATION` in `src/content/identityExamples.ts`.
- **They/them** for anyone whose pronouns are not stated.
- **Calm, never gamified.** No streaks, points, badges or scores. Where I am shows words, never numbers.
- **Never call the assessment validated or scientific.**
- **The book's text is never committed.** `src/content/licensed` is gitignored.

## The app is one plan, in five parts

Plain names lead. The book's chapter name is a small subtitle. Names live in `src/content/names.ts`.

| Part | Plain name | Book name | Page |
|---|---|---|---|
| 1 | Who I am | The Driver's Seat | `/identity` |
| 2 | Where I am | The Rules of the Road | `/assessment` |
| 3 | My development opportunity | The Windshield | `/focus`, `/cycle/new`, `/cycle/setup`, `/cycle` |
| 4 | My system | The Vehicle Controls | `/road` |
| 5 | My progress | | Today `/dashboard`, My week `/reflect` |

- **My plan** (`/plan`) shows all five on one page, prints, and has a "Copy for my AI" prompt.
- **Today** (`/dashboard`) is the day's agenda: the check-in, routines for this weekday, people
  who are due, the weekly look back, and the diagram of the system with open seats.
- **Tools** sit off the main path: Set the Tone, The Glove Box, Help me with this, journal, library, feedback.

## Decisions already made

- **FORGE has five rules.** Each gets a **FORGE statement** (never called a "line"), a few sentences long,
  with a starter that fits the rule (`src/content/forgeLines.ts`):
  F "I am", O "I know I'm on course when", R "This matters to me because",
  G "To close the gap, I am learning to", E "When it gets hard, I".
- **My statement** is the one "I am" paragraph that pulls the five together. The daily check-in asks about
  it as a whole. The five are measured in Where I am, at the start and at day 30.
- **FORGE is a sequence.** Vision first (F and O), then the why (R), then the gap (G), with E keeping it together.
- **A development opportunity is something done differently, on purpose, for 30 days.** One at a time.
  Four questions for any opportunity (`PLAN_STEPS` in `src/content/weekOne.ts`): what day 30 looks like,
  what I'll do differently and when, what gets in the way, what I'll do then. Then who knows the plan.
  Opportunities started with the earlier five questions (`SETUP_STEPS`) finish with them.
- **Weeks:** Set it up, Get it going, Clear the way, Make it last.
- **The accountability partner** knows your plan, checks on you, tells you the truth and notices the wins.
  Never reduce them to "who finds out when you fail".
- **My system has two halves:** My routines (The Vehicle Controls, the fixed scheduled things) and
  My people. The last row of My routines, folded like the areas, is **Habits I'm stopping**
  (in The Road to Renewal, **What I'm fasting from**; Both Hands never says "fast"). It is private: it reaches a coach only
  through its own share, and never the AI, the calendar, My plan or the map. Daily answer Kept it / Slipped, no counts.
  There is no limit per kind of person. The app does not use the word "council".
  The Center Console is a part of the car in the book. It is never a name for the people.
  It is the book name under Set the Tone.
- **Chapter by chapter** (`/chapters`) is the rest of the book after FORGE (chapters 9 and 10): book chapters 1 to 8,
  one a week, in order, starting on a Monday. Today offers it only after day 30 (a cycle completed or past day 30), or a
  cohort admin starts it for the group. Never right after setup. The book is required. My week asks how the Road Test
  went; the next chapter waits until the last one is looked back on. Chapters with no real home in the app get none
  (Vehicle Type). Coaches see it only through its own share. The six manager sessions stay an add-on.
  Without the book, it unlocks in the app for $12.99, once (Stripe Checkout, `ChapterAccess`). Unlocked chapters show the
  opening, the four lessons and Refuel; the Ed and Jay story never shows. That text is `chapter-text.json`, built by
  `scripts/build-chapter-text.py` and uploaded at /setup. Never committed.
  Themes, homes and words: `src/content/chapters.ts`.
- **Privacy policy and terms** (`/privacy`, `/terms`) are public pages, linked from sign-in, sign-up, More and Settings.
  Their words live in `src/content/legal.ts` and must match what the code does: if a feature starts sending something new to
  the AI, a coach or a provider, update that file in the same pull request. Clients delete their own account from Settings
  (Delete my account, email typed to confirm; demo accounts can't).
- **Membership:** the first 30-day development opportunity is free with no card; then $9.99 a month or $79 a year
  (Stripe subscription, `Membership`), including Chapter by chapter. The trial ends 30 days after the first opportunity
  starts (or after sign-up if none), capped at 60 days. After it, the app is read-only: saving actions call
  `requireMember()` (`src/lib/membershipServer.ts`); settings, sharing, deleting and downloads stay open. Coaching clients,
  cohort members, demo accounts and people an admin marks sponsored never pay. One line at the top in the last five days,
  one email three days before and one at the end, nothing more. It starts on `MEMBERSHIP_STARTS_ON` (YYYY-MM-DD, a server
  setting); unset means off and nothing shows. Accounts older than that date get 30 days from it. Rules: `src/lib/membership.ts`.
  Words and prices: `src/content/membership.ts`. New saving actions must use `requireMember()`.
  The complete guide gets a membership page when the start date is set.
- **The Road to Renewal is hidden for now.** `RENEWAL_OPEN` in `src/lib/edition.ts` is false: new people aren't
  offered it, Settings shows no book switch, and codes can't open it. Anyone already in it keeps it. Don't mention it
  in anything client-facing (walkthrough, guide, emails) until the author reopens it.
- **First sign-in** opens with the welcome video (`/onboarding`), then the program choice and Getting started.
  The video and the complete guide also live at `/welcome`, under More and on the Guide page. Wording: `src/content/welcome.ts`.
- **Terms the author may still change:** "development opportunity" and the page name "My plan".
  The author is weighing "development plan" against coaching-market language.

## Open items

- Drafts waiting for the author in Content review: the privacy policy and terms (a lawyer should read both; the author still
  needs to choose a contact email address, the refund window and the governing state), the four questions, the week names, ideas by seat,
  the rewritten FORGE examples, the reworded O and G questions, the "said upfront" box, the AI prompt,
  Chapter by chapter (the themes, the homes and the on-screen words).
- Stripe is a test sandbox: claim it into the author's Stripe account and switch to live keys before real payments.
  For membership also: switch on Stripe's customer page (for card changes), then set `MEMBERSHIP_STARTS_ON` on Vercel.
- Not set up yet: outgoing email, two-step sign-in, a database backup check, the Renewal Amazon link,
  a pilot start date. The author planned to make the repository private.

## Working on the code

- Next.js App Router with server actions, Prisma with Postgres, Tailwind with CSS variable tokens.
- The schema is pushed at build (`prisma db push`), so changes must be additive.
- Unit tests: `npm run db:reset && npm test`.
- End to end (needs a production build and a running server on port 3000):
  `npm run build`, start the app, `npm run db:reset`, then `BASE_URL=http://localhost:3000 npm run test:e2e`.
  It walks 42 checks and its selectors use on-screen wording, so wording changes usually need test updates.
- Work on a branch and open a pull request against `main`. Squash merge, only on "Merge".
- **The complete guide** (`public/both-hands-guide.pdf`) is built from `docs/guide/guide.html` with
  `npx tsx scripts/build-guide.ts`. When what a person sees changes, update the guide's words (and screenshots in
  `docs/guide/shots` if a screen changed) and rebuild it in the same pull request.
- `docs/app-walkthrough.md` describes the app for NotebookLM and new users. When a change alters what a
  person sees (names, steps, questions), update it in the same pull request.
