/**
 * WELCOME: the first screen after sign-in, the welcome video, the complete guide, and the email sent when
 * an administrator approves a sign-up. Build-team wording: DRAFT FOR AUTHOR REVIEW.
 */
export const WELCOME_STATUS: "draft" | "approved" = "draft";

/** Files served by the app. The video's script and voice were approved by the author. */
export const WELCOME_FILES = {
  video: "/welcome/both-hands-welcome.mp4",
  poster: "/welcome/both-hands-welcome-poster.jpg",
  guide: "/both-hands-guide.pdf",
} as const;

export const WELCOME_COPY = {
  title: (first: string) => `Welcome, ${first}.`,
  intro: "Watch this first. In about ninety seconds, it shows how the whole app fits together. Then choose your program and set up, in one sitting.",
  videoLabel: "Welcome to Both Hands on the Wheel, about ninety seconds",
  guideLine: "Want the full picture? Read the complete guide, every part of the app with pictures.",
  guideButton: "The complete guide (PDF)",
  pageTitle: "Welcome video",
  pageIntro: "How the whole app fits together, in about ninety seconds. The complete guide has every part, with pictures.",
};

/** The email sent when an administrator approves a sign-up. The app does the explaining; this gets them in. */
export function approvedEmail(first: string, appUrl: string) {
  const signIn = `${appUrl}/login`;
  const guide = `${appUrl}${WELCOME_FILES.guide}`;
  const esc = (x: string) => x.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const subject = "You're in: welcome to Both Hands on the Wheel";
  const text = [
    `Hi ${first},`,
    "",
    "You're approved. Welcome to Both Hands on the Wheel.",
    "",
    "Sign in, and the app starts with a short video that shows how it all fits together. Then set aside about thirty minutes, in one sitting, for setup.",
    "",
    `Sign in: ${signIn}`,
    "",
    `Want the full picture first? Here's the complete guide: ${guide}`,
    "",
    "Questions? Just reply to this email.",
  ].join("\n");
  const html = [
    `<p>Hi ${esc(first)},</p>`,
    "<p>You're approved. Welcome to Both Hands on the Wheel.</p>",
    "<p>Sign in, and the app starts with a short video that shows how it all fits together. Then set aside about thirty minutes, in one sitting, for setup.</p>",
    `<p><a href="${signIn}" style="display:inline-block;background:#1E2F4A;color:#ffffff;padding:12px 22px;border-radius:10px;text-decoration:none;font-weight:600">Sign in</a></p>`,
    `<p>Want the full picture first? <a href="${guide}">Read the complete guide</a>.</p>`,
    "<p>Questions? Just reply to this email.</p>",
  ].join("");
  return { subject, text, html };
}
