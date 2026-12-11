/** The welcome: the approval email gets people in, and points to the guide; the first screen carries the video. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { approvedEmail, WELCOME_FILES, WELCOME_COPY } from "../src/content/welcome";
import { RENEWAL_OPEN } from "../src/lib/edition";

test("the approval email signs them in and points to the guide, in plain words", () => {
  const e = approvedEmail("Sam <b>", "https://app.example");
  assert.match(e.text, /Sign in: https:\/\/app\.example\/login/);
  assert.ok(e.text.includes(`https://app.example${WELCOME_FILES.guide}`));
  assert.ok(e.html.includes("Sam &lt;b&gt;"), "the name is escaped in the HTML");
  for (const t of [e.subject, e.text, e.html, ...Object.values(WELCOME_COPY).filter((x): x is string => typeof x === "string")]) {
    assert.ok(!/[—–]/.test(t), "no dashes");
    assert.ok(!/\b(steady|drift|rhythm|navigate|resonate|holds?|held|actually|honestly|genuinely|nobody|everybody)\b/i.test(t), `style: ${t}`);
  }
});

test("The Road to Renewal stays hidden until the author opens it again", () => {
  assert.equal(RENEWAL_OPEN, false);
});
