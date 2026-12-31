/**
 * The privacy policy and terms of use, in plain words, and the words around deleting an account.
 * DRAFT: written by the build team from what the app does today. The author approves the wording,
 * and a lawyer should read both before the pilot. Facts here must match the code: if a feature
 * starts sending something new to the AI, to a coach or to a provider, change this file in the same pull request.
 */
export const LEGAL_STATUS: "draft" | "approved" = "draft";

/** The date shown at the top of both pages. Change it whenever either page changes. */
export const LEGAL_UPDATED = "December 30, 2026";

/** Where people write with a privacy question or request. The author has not named an email address yet. */
export const LEGAL_CONTACT = { label: "mosleyfoundry.com", href: "https://www.mosleyfoundry.com" };

export type LegalSection = { heading: string; paragraphs: string[] };

export const PRIVACY_INTRO =
  "Both Hands on the Wheel is a coaching app from Mosley Foundry, created by Jason Mosley. This page says what the app keeps, why, who can see it, and what you can do about it. We wrote it in plain words on purpose.";

export const PRIVACY: LegalSection[] = [
  {
    heading: "What the app keeps",
    paragraphs: [
      "Your account: your name, your email address and your password. The password is stored scrambled, so no one can read it, including us.",
      "What you write and choose in the app: your FORGE statements and My statement, your answers in Where I am, your development opportunity, My system, the people you add, check-ins, weekly look backs, Set the Tone, the Glove Box, your journal, notes on chapters, and any feedback report you upload.",
      "Your settings, such as reminders, your time zone and your calendar link.",
      "A short record of sign-in attempts (the email address used, the time, and whether it worked), so the app can slow down anyone guessing passwords.",
      "If you become a member or unlock Chapter by chapter, a record of your plan, what you paid and when, and the references Stripe gives us to find your payments. Stripe takes your card details. They never reach the app, and we never see them.",
    ],
  },
  {
    heading: "Why the app keeps it",
    paragraphs: [
      "To run the app for you: to show your plan back to you, keep track of your 30 days, and send the reminders you switch on.",
      "To run your membership: to know when your free 30 days end, to send one email shortly before and one when they have ended, and to know whether your membership is paid.",
      "To run the AI features when you use them (see below).",
      "We don't sell your information, we don't show ads, and the app has no tracking or advertising cookies. It uses one cookie to keep you signed in.",
    ],
  },
  {
    heading: "Who can see it",
    paragraphs: [
      "You can see everything you enter.",
      "Your coach sees only what you share on the Sharing page, one area at a time, and you can switch any of it off. Habits I'm stopping reaches a coach only through its own share. Your private journal is never shared.",
      "When you ask someone for an honest view in Where I am, the link you send them shows your five FORGE statements and your first name. Nothing else.",
      "The people who run the app can reach the database to keep it working and fix problems. They don't read your entries unless you ask them to look into a problem.",
    ],
  },
  {
    heading: "The AI features",
    paragraphs: [
      "Some parts of the app use AI from Anthropic, the company that makes Claude. These are Help me with this, the help with writing your FORGE statements, Set the Tone, the Where I am report, the draft message to the person you ask for an honest view, and the notes that help a coach prepare.",
      "When you use one of these, what it needs is sent to Anthropic to write the answer: what you typed, and the parts of your plan that answer is about. Your private journal and Habits I'm stopping are never sent to the AI.",
      "Under Anthropic's business terms, it may not use what the app sends to train its models. Anthropic keeps it only for a limited time, for safety checks, and then deletes it.",
      "Your Help me with this conversations stay in the app for the number of days you choose in Settings (90 unless you change it), and then they're deleted. You can delete them all at any time, or switch Help me with this off.",
      "Copy for my AI on My plan copies your plan so you can paste it into an AI you use yourself. The app sends nothing anywhere when you do that. Whatever you paste follows that AI's own rules.",
    ],
  },
  {
    heading: "Companies that help run the app",
    paragraphs: [
      "Vercel hosts the app. A database provider stores the data. Anthropic provides the AI. Stripe handles payments. Resend sends the emails you switch on. Each one handles your information only to do that job for us.",
      "If you add the app's calendar link to Google, Apple or Outlook, that calendar shows your routines, check-ins with your people and coaching sessions, and its own privacy rules apply there.",
    ],
  },
  {
    heading: "What you can do",
    paragraphs: [
      "Download a copy: History & export has your development summary.",
      "Erase your entries and keep your account: Start over, at the bottom of Settings.",
      "Cancel your membership on the Membership page, any time.",
      "Delete your account and everything in it: Delete my account, at the bottom of Settings. It's gone from the app right away. Copies in the database provider's backups are replaced on their own over a short time.",
      "Ask us anything, or ask for a copy or a correction, through the contact below.",
    ],
  },
  {
    heading: "Keeping it safe",
    paragraphs: [
      "The app runs over an encrypted connection, stores passwords scrambled, and limits repeated sign-in attempts. No system is perfect. If something goes wrong that affects your information, we'll tell you.",
    ],
  },
  {
    heading: "Who the app is for",
    paragraphs: [
      "The app is for adults 18 and older. We don't knowingly keep information about anyone younger.",
    ],
  },
  {
    heading: "Changes to this page",
    paragraphs: [
      "If we change this page in a way that matters, we'll say so in the app before the change takes effect. The date at the top shows the last change.",
    ],
  },
];

export const TERMS_INTRO =
  "These are the terms for using Both Hands on the Wheel, a coaching app from Mosley Foundry. By creating an account, you agree to them.";

export const TERMS: LegalSection[] = [
  {
    heading: "What the app is",
    paragraphs: [
      "The app helps you put the ideas in Both Hands on the Wheel into practice, with or without a coach.",
      "It's a coaching tool. It is no substitute for therapy, medical care, or legal or financial advice. If you're in crisis, call your local emergency number.",
      "Where I am is a way to reflect on yourself. It is not a test or a diagnosis.",
    ],
  },
  {
    heading: "Your account",
    paragraphs: [
      "You need to be 18 or older. Use your real name and an email address you can reach, and keep your password to yourself. You're responsible for what happens under your account.",
    ],
  },
  {
    heading: "What you write is yours",
    paragraphs: [
      "You own what you write in the app. You let Mosley Foundry store it and process it only to run the app for you, as the privacy policy describes.",
    ],
  },
  {
    heading: "The book",
    paragraphs: [
      "The book's ideas, words and exercises belong to Jason Mosley. You may use them in the app for your own development. Please don't copy them out to share or sell.",
    ],
  },
  {
    heading: "AI suggestions",
    paragraphs: [
      "Some features use AI. An AI suggestion can be wrong or miss what matters to you. Read it as a starting point. The decisions are yours.",
    ],
  },
  {
    heading: "Payments",
    paragraphs: [
      "Your first 30-day development opportunity is free, and no card is needed to start. It ends 30 days after that first opportunity starts (or 30 days after you sign up, if you haven't started one), and never more than 60 days after you sign up.",
      "To keep going after that, a membership costs $9.99 a month or $79 a year. It renews automatically at that price, each month or each year, until you cancel. Stripe takes the payment.",
      "You can cancel any time on the Membership page. You keep everything until the end of the time you paid for, and nothing renews after that.",
      "If your free 30 days end without a membership, the app becomes read-only. Nothing you wrote is deleted, and you can still download it or delete your account.",
      "If your coach or your program covers your membership, the app never asks you to pay.",
      "A membership includes Chapter by chapter. Without a membership, Chapter by chapter can be unlocked once for $12.99, and that never renews.",
      "If we change the price, we'll tell you before it applies to you, and you can cancel before then.",
      "If you want a refund, write to us within 30 days of paying.",
    ],
  },
  {
    heading: "Using the app fairly",
    paragraphs: [
      "Don't use the app to harm anyone, to break the law, or to get into someone else's account, and don't try to break or overload it. We may turn off an account that does.",
    ],
  },
  {
    heading: "Leaving",
    paragraphs: [
      "You can delete your account at any time from Settings. If we ever stop offering the app, we'll tell you first and give you time to download your summary.",
    ],
  },
  {
    heading: "Limits",
    paragraphs: [
      "We work to keep the app running and correct, and we provide it as it is. We can't promise it will be free of every error or available every minute.",
      "As far as the law allows, Mosley Foundry isn't responsible for indirect losses from using the app, and its total responsibility to you is no more than what you paid in the past 12 months.",
    ],
  },
  {
    heading: "Changes to these terms",
    paragraphs: [
      "If we change these terms in a way that matters, we'll say so in the app before the change takes effect. If you keep using the app after that, the new terms apply.",
    ],
  },
];

/** The line under Create account, and the small links on the sign-in pages. */
export const LEGAL_LINKS = {
  agree: "By creating an account, you agree to the",
  terms: "Terms",
  and: "and the",
  privacy: "Privacy policy",
  footer: "Privacy policy and terms",
  contact: "Questions, or a request about your information? Write to us through",
};

/** Delete my account, at the bottom of Settings. */
export const DELETE_ACCOUNT = {
  title: "Delete my account",
  body: "This deletes your account and everything in it, for good: your plan, your statements, your scores, My system, your people, check-ins, reflections, journal, feedback files and AI conversations. Your coach loses what you shared.",
  keep: "To keep a copy first, open History & export and download your development summary. Start over, above, erases your entries and keeps your account.",
  confirm: "Type your email address to confirm",
  button: "Delete my account for good",
  mismatch: "That isn't the email address on this account.",
  demo: "The demo account can't be deleted.",
  done: "Your account and everything in it have been deleted.",
};
