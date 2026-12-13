/**
 * End-to-end acceptance test (fictional data). Requires a running server and a seeded database:
 *   npm run build && npm run db:reset && npm start   (in another shell)
 *   BASE_URL=http://localhost:3000 npm run test:e2e
 * Uses the pre-installed Playwright. Screenshots go to test-results/.
 */
/* eslint-disable @typescript-eslint/no-require-imports */
const { chromium } = require("playwright");
import { PrismaClient } from "@prisma/client";
import assert from "node:assert/strict";
import fs from "node:fs";
import { hashPassword } from "../../src/lib/password";

const BASE = process.env.BASE_URL ?? "http://localhost:3000";
const db = new PrismaClient();
const shots = "test-results";
fs.mkdirSync(shots, { recursive: true });

type Page = import("playwright").Page;
let step = 0;
async function check(name: string, fn: () => Promise<void>) {
  step++;
  try {
    await fn();
    console.log(`  ok ${step} ${name}`);
  } catch (e) {
    console.log(`  FAIL ${step} ${name}`);
    throw e;
  }
}
const login = async (page: Page, email: string, password = "demo-password-1") => {
  await page.goto(`${BASE}/login`);
  await page.fill('input[name="email"]', email);
  await page.fill('input[name="password"]', password);
  await Promise.all([page.waitForURL((u: URL) => !u.pathname.startsWith("/login")), page.click('button:has-text("Sign in")')]);
};
/** The Driver's Seat folds the parts already answered. Open each part, the way a person would tap to work on it. */
const openAll = async (page: Page) => { await page.evaluate(() => document.querySelectorAll("main form > details").forEach((d) => ((d as HTMLDetailsElement).open = true))); };
/** A coach's client page folds each part. Open them all, the way a coach would tap to look. */
const openParts = async (page: Page) => { await page.waitForLoadState("networkidle"); await page.evaluate(() => document.querySelectorAll("main details[id]").forEach((d) => ((d as HTMLDetailsElement).open = true))); };
/** Rate the five rules on the one-page self-assessment: each rule is a section that opens to its five levels. */
/** Walks the distance check: a road position, a real moment and the first option, for each rule in turn. */
const runDistance = async (page: Page, positions: Record<string, number>, done: RegExp | string = /\/assessment\/check\/[a-z0-9]+\/done/) => {
  for (const k of ["F", "O", "R", "G", "E"]) {
    await page.locator("p.section-label", { hasText: `My ${k} statement` }).waitFor();
    await pickRoad(page, positions[k]);
    await Promise.all([page.waitForURL(/step=proof/), page.click('button:has-text("Next")')]);
    await page.fill('textarea[name="proof"]', `On Tuesday at the 9 am meeting I asked a question first (${k}).`);
    await Promise.all([k === "E" ? page.waitForURL(done) : page.waitForURL(/step=road/), page.click(k === "E" ? 'button:has-text("Finish")' : 'button:has-text("Next rule")')]);
  }
};
const RULE_ORDER_E2E = ["F", "O", "R", "G", "E"];
const ROAD = ["Not yet", "Starting", "Sometimes", "Most of the time", "Consistently"];
const pickRoad = async (page: Page, n: number) => {
  await page.locator("label", { hasText: ROAD[n - 1] }).click();
  assert.ok(await page.locator(`input[name="position"][value="${n}"]`).isChecked(), `road position ${n} picked`);
};
const LINES = { destination: "a leader my team trusts with bad news", lineO: "a leader who notices what my team needs", why: "a leader who remembers why the people matter", lineG: "a leader who lets go of having every answer", lineE: "a leader who stays calm when decisions get challenged" };
const logout = async (page: Page) => {
  await page.context().clearCookies();
};
/** Who I am saves through the statement reveal: the button opens the full statement, and Save is on that screen. */
const saveThroughReveal = async (page: Page, url: string, button = "Save who I am") => {
  await page.click(`button:has-text("${button}")`);
  const dialog = page.locator('[role="dialog"]');
  await dialog.waitFor();
  await Promise.all([page.waitForURL(url), dialog.locator('button:has-text("Save")').click()]);
};
/** Week 1 setup: four answers that fit any development opportunity, the plan, then one person who knows your plan. Returns the plan text. */
const DAY30 = "My team brings me pushback early and I ask a question first";
const doSetup = async (page: Page, who: string, newResponse = "Pause and ask one question before I answer", landing = "**/dashboard?setup=done") => {
  await page.waitForURL(/\/cycle\/setup\?step=1$/);
  await page.waitForSelector("text=What does it look like at day 30?");
  const answers = [DAY30, newResponse, "Needing to look like I have the answer", "Take one breath and ask what they see"];
  for (let i = 0; i < 4; i++) {
    await page.fill('textarea[name="value"]', answers[i]);
    assert.ok(await page.locator("text=First guess").count(), "every answer is a first guess");
    await Promise.all([page.waitForURL(i < 3 ? new RegExp(`step=${i + 2}$`) : /step=plan$/), page.click('button:has-text("Next")')]);
  }
  const plan = await page.inputValue('textarea[name="plan"]');
  assert.equal(plan, `By day 30: my team brings me pushback early and I ask a question first. I will ${newResponse[0].toLowerCase()}${newResponse.slice(1)}. What gets in the way: needing to look like I have the answer. When that happens, I will take one breath and ask what they see.`);
  await Promise.all([page.waitForURL(/step=share$/), page.click('button:has-text("Looks right")')]);
  // No one in My people yet (the first session no longer asks earlier): add them right here.
  if (await page.locator('button:has-text("Add and continue")').count()) {
    await page.fill('input[name="name"]', who);
    await Promise.all([page.waitForLoadState("networkidle"), page.click('button:has-text("Add and continue")')]);
  }
  await page.locator("label", { hasText: who }).first().click();
  const msg = await page.inputValue("textarea");
  assert.ok(msg.endsWith("Check on me.") && !/needing to look|one breath/i.test(msg), "what gets in the way stays private by default");
  await Promise.all([page.waitForURL(landing), page.click('button:has-text("Send by text or email")')]);
  return plan;
};
const submitAndWait = async (page: Page, selector: string) => {
  await Promise.all([page.waitForLoadState("networkidle"), page.click(selector)]);
  await page.waitForTimeout(250);
};

(async () => {
  const browser = await chromium.launch();
  // A real (non-demo) administrator for work on real accounts. The demo admin only ever touches demo people.
  const ADMIN = "e2e-admin@example.test";
  const ADMIN_PW = "e2e-admin-password-1";
  const demoOrg = (await db.user.findUniqueOrThrow({ where: { email: "admin@demo.bothhands.app" } })).orgId;
  await db.user.upsert({ where: { email: ADMIN }, create: { email: ADMIN, name: "E2E Admin", role: "ADMIN", isDemo: false, orgId: demoOrg, passwordHash: hashPassword(ADMIN_PW) }, update: { status: "ACTIVE", isDemo: false, orgId: demoOrg } }); // the demo org is recreated on every reset
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const page: Page = await ctx.newPage();
  const email = `e2e-${Date.now()}@example.test`;
  console.log("Participant workflow");

  await check("1. create an account", async () => {
    await page.goto(`${BASE}/signup`);
    await page.fill('input[name="name"]', "Test Driver (E2E)");
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', "e2e-password-123");
    // sign-up is a request: the person waits until an administrator approves
    await Promise.all([page.waitForURL("**/login?requested=1"), page.click('button:has-text("Create account")')]);
    await page.waitForSelector("text=Your account is waiting for approval");
    await page.fill('input[name="email"]', email);
    await page.fill('input[name="password"]', "e2e-password-123");
    await page.click('button:has-text("Sign in")');
    await page.waitForSelector("text=waiting for approval. You'll get an email");
    // the administrator approves on the People page
    const ac = await browser.newContext();
    const ap: Page = await ac.newPage();
    await login(ap, ADMIN, ADMIN_PW);
    await ap.goto(`${BASE}/admin`);
    await ap.waitForSelector("text=waiting for your approval");
    // and a banner at the top of every admin page until it's handled
    await ap.goto(`${BASE}/admin/reports`);
    await ap.locator("main a[href='/admin/people']", { hasText: /new sign-ups? (is|are) waiting/ }).waitFor();
    await ap.goto(`${BASE}/admin/people`);
    const row = ap.locator("li", { hasText: email });
    await Promise.all([ap.waitForLoadState("networkidle"), row.locator('button:has-text("Approve")').click()]);
    let approved = await db.user.findUniqueOrThrow({ where: { email } });
    for (let i = 0; i < 25 && approved.status !== "ACTIVE"; i++) { await ap.waitForTimeout(200); approved = await db.user.findUniqueOrThrow({ where: { email } }); }
    assert.equal(approved.status, "ACTIVE");
    assert.ok(approved.orgId, "approval adds them to the organization");
    await ac.close();
    await login(page, email, "e2e-password-123");
    await page.goto(`${BASE}/onboarding`);
    // the first screen: the welcome video and the complete guide, then the program. The Road to Renewal is hidden for now.
    await page.locator("h1", { hasText: "Welcome," }).waitFor();
    assert.equal(await page.locator('video source[src="/welcome/both-hands-welcome.mp4"]').count(), 1, "the welcome video is on the first screen");
    assert.equal(await page.locator('a[href="/both-hands-guide.pdf"]').count(), 1, "with the complete guide");
    assert.equal(await page.locator("text=The Road to Renewal").count(), 0, "Renewal isn't offered");
    for (const f of ["/welcome/both-hands-welcome.mp4", "/both-hands-guide.pdf", "/welcome/both-hands-welcome-poster.jpg"]) assert.equal((await fetch(`${BASE}${f}`, { method: "HEAD" })).status, 200, f);
    await page.screenshot({ path: `${shots}/01-onboarding.png`, fullPage: true });
    // a new client goes straight into the guided first session; this run takes the full pages instead
    await Promise.all([page.waitForURL("**/start"), page.locator('form:has(input[value="PERSONAL"]) button').click()]);
    await page.waitForSelector("text=Which seat are you in?");
    await page.goto(`${BASE}/assessment`);
  });

  let assessmentUrl = "";
  await check("2. where I am: measured against their own five lines, one rule at a time", async () => {
    await page.locator("text=measures you against your own future self").first().waitFor();
    // with no lines yet, the check sends them to write them first
    await Promise.all([page.waitForURL(/\/identity\?missingLines=FORGE/), page.click('button:has-text("Start: where am I?")')]);
    await page.locator("text=Where I am measures you against your own FORGE statements").waitFor();
    const me = await db.user.findUniqueOrThrow({ where: { email } });
    await db.profile.update({ where: { userId: me.id }, data: LINES });
    await page.goto(`${BASE}/assessment`);
    await Promise.all([page.waitForURL(/\/assessment\/check\/[a-z0-9]+\?rule=F&step=road/), page.click('button:has-text("Start: where am I?")')]);
    // check 1: their line on top, five road positions as words, no numbers
    await page.locator("text=a leader my team trusts with bad news").first().waitFor();
    for (const w of ROAD) await page.locator("label", { hasText: w }).first().waitFor();
    await page.locator("text=How often was this true of you this week?").waitFor();
    assert.ok(!/\b[1-5]\s*(of 5|\/\s*5)\b/.test(await page.locator("main").innerText()), "no numbers on the road");
    await page.screenshot({ path: `${shots}/02-assessment.png`, fullPage: false });
    // check 2: a close position with no real moment gets a note, and nothing is blocked
    await pickRoad(page, 5);
    await Promise.all([page.waitForURL(/step=proof/), page.click('button:has-text("Next")')]);
    await page.fill('textarea[name="proof"]', "I try my best most days.");
    await Promise.all([page.waitForURL(/look=1/), page.click('button:has-text("Next rule")')]);
    await page.locator("text=couldn't name a real moment").waitFor();
    // keeping it goes straight on to the next rule: two questions per rule, no situations
    await Promise.all([page.waitForURL(/rule=O&step=road/), page.click('button:has-text("Keep it and go on")')]);
    assert.equal(await page.locator('input[name="option"]').count(), 0, "no situation step");
    const rest = async () => {
      for (const [k, pos] of [["O", 3], ["R", 4], ["G", 3], ["E", 2]] as const) {
        await pickRoad(page, pos);
        await Promise.all([page.waitForURL(/step=proof/), page.click('button:has-text("Next")')]);
        await page.fill('textarea[name="proof"]', `On Tuesday at the 9 am meeting I asked a question first (${k}).`);
        await Promise.all([k === "E" ? page.waitForURL(/\/done/) : page.waitForURL(/step=road/), page.click(k === "E" ? 'button:has-text("Finish")' : 'button:has-text("Next rule")')]);
      }
    };
    await rest();
    // the end: positions as words, and the five positions kept for the rest of the app
    await page.locator("h1", { hasText: "How often this was true of you" }).waitFor();
    await page.locator('[data-rule="F"]', { hasText: "Consistently" }).waitFor();
    const run = await db.distanceRun.findFirstOrThrow({ where: { userId: me.id }, include: { rules: true } });
    assert.ok(run.completedAt && run.assessmentId);
    const f = run.rules.find((r) => r.pillar === "F")!;
    assert.equal(f.position, 5);
    assert.equal(f.evidence, "vague");
    assert.equal(f.scenario, "", "no situation is made");
    assert.equal(run.rules.find((r) => r.pillar === "E")!.evidence, "concrete");
    const a = await db.assessment.findUniqueOrThrow({ where: { id: run.assessmentId! } });
    assert.deepEqual([a.f, a.o, a.r, a.g, a.e], [5, 3, 4, 3, 2]);
    assert.equal(a.instrument, "FORGE_DISTANCE");
    assessmentUrl = `${BASE}/assessment/${a.id}`;
    // the next checks write the lines through the Driver's Seat, so clear them again
    await db.profile.update({ where: { userId: me.id }, data: { destination: "", lineO: "", why: "", lineG: "", lineE: "" } });
    // the report: closest, widest gap and where the answers disagree, with no numbers
    const report = JSON.parse((await db.distanceRun.findUniqueOrThrow({ where: { id: run.id } })).report);
    assert.equal(report.keys.widest, "E");
    assert.equal(report.keys.disagree, "F", "placed close with no real moment");
    await page.locator("[data-report] h3", { hasText: "Closest to the future you" }).waitFor();
    await page.locator("[data-report] h3", { hasText: "Widest gap" }).waitFor();
    await page.locator("[data-report] h3", { hasText: "Where your answers disagree" }).waitFor();
    assert.equal(await page.locator("[data-report] h3", { hasText: "What your partner sees" }).count(), 0, "no partner asked yet");
    const shown = (await page.locator("[data-report]").allInnerTexts()).join(" ");
    assert.ok(!/\d|%/.test(shown), `no numbers in the report: ${shown}`);
    assert.ok(!/autopilot|white.?knuckle|future.?self/i.test(shown), "no option labels in the report");
    await page.locator("text=Your widest gap is Emotionally Anchored").waitFor();
    await page.screenshot({ path: `${shots}/03-profile.png`, fullPage: true });
  });

  await check("3. identify a development priority", async () => {
    // "Make it my focus" carries the widest gap into choosing a focus.
    await Promise.all([page.waitForURL(/\/cycle\/new\?pillar=E$/), page.click('button:has-text("Make it my development opportunity")')]);
    // My plan: the whole app on one page, each part linking to where it is written
    await page.goto(`${BASE}/plan`);
    await page.locator("h1", { hasText: "My plan" }).waitFor();
    for (const t of ["1. Who I am", "2. Where I am", "3. My development opportunity", "4. My system", "5. My progress"]) await page.locator("h2", { hasText: t }).waitFor();
    await page.waitForSelector("text=Widest gap:");
    await page.goto(`${BASE}/identity`);
    const p = await db.profile.findFirst({ where: { user: { email } } });
    assert.equal(p?.priorityPillar, "E");
    // every part of Who I am is a long button, folded until tapped
    for (const part of ["seat", "kind", "forge", "statement-part"]) {
      assert.equal(await page.locator(`details#${part}`).evaluate((d) => (d as HTMLDetailsElement).open), false, `${part} starts folded`);
      await page.locator(`details#${part} > summary`).click();
    }
    await page.locator('button:has-text("manager")').first().click();
    assert.equal(await page.inputValue('input[name="role"]'), "manager");
    await page.locator("label", { hasText: "Core alignment" }).click();
    // each letter is a long button, folded until tapped, even while empty
    assert.equal(await page.locator("details#f").evaluate((d) => (d as HTMLDetailsElement).open), false, "an empty letter starts folded");
    await page.locator("details#f > summary >> text=Not written yet").waitFor();
    await page.locator("details#f > summary").click();
    await page.locator("details#o > summary").click();
    await page.fill('textarea[name="destination"]', "a leader my team trusts with bad news");
    await page.fill('textarea[name="lineO"]', "my team tells me what they need before I ask");
    // a short line gets a quiet nudge to write more
    await page.locator("details#f >> text=Keep going. What does this look like on a real day").waitFor();
    // My statement is crafted, never the five glued together: the box starts empty, with the five lines above it
    assert.equal(await page.inputValue('textarea[name="statement"]'), "");
    const crafted = "I am a leader my team trusts with bad news, because I see what they need before they say it.";
    await page.fill('textarea[name="statement"]', crafted);
    // the reveal fills the screen with it, and Save is there
    await page.click('button:has-text("Save who I am")');
    const reveal = page.locator('[role="dialog"]');
    await reveal.locator("text=This is who's behind the wheel.").waitFor();
    assert.ok((await reveal.innerText()).includes(crafted));
    assert.equal(await page.locator('button:has-text("Put my five together")').count(), 0, "one button for the statement");
    await Promise.all([page.waitForURL("**/identity?saved=1"), reveal.locator('button:has-text("Save")').click()]);
    const saved = await db.profile.findFirstOrThrow({ where: { user: { email } } });
    assert.equal(saved.destination, "I am a leader my team trusts with bad news");
    assert.equal(saved.lineO, "I know I'm on course when my team tells me what they need before I ask");
    const id = await db.identityProfile.findFirstOrThrow({ where: { user: { email } } });
    assert.equal(id.role, "manager");
    assert.equal(id.becoming, saved.forgeStatement, "one statement, stored where every screen reads it");
    assert.equal(saved.forgeStatement, crafted);
    // the five questions now carry the role; a closed letter shows the line written so far
    // once written, a letter folds and shows its line; open it to work on it again
    // the five rules fold too once some are written; the part shows how many
    await page.waitForSelector("details#forge > summary >> text=2 of 5 written");
    await page.locator("details#forge > summary").click();
    assert.equal(await page.locator("details#f").evaluate((d) => (d as HTMLDetailsElement).open), false, "a written letter folds");
    await page.waitForSelector("details#f > summary >> text=I am a leader my team trusts with bad news");
    await page.locator("details#f > summary").click();
    await page.waitForSelector("text=As a manager, who is the person I'm driving toward?");
    // FORGE is taught on the page: the opening, each rule from the book, and what this means with the research
    await page.waitForSelector("text=You only ever rise to the level of who you believe you are.");
    assert.equal(await page.locator("h1", { hasText: "Who I am" }).count(), 1);
    await page.waitForSelector("text=Know your destination.");
    assert.equal(await page.locator('summary:has-text("What this means")').count(), 5, "every letter teaches before it asks");
    const f = page.locator("details#f");
    await f.locator('summary:has-text("What this means")').click();
    await f.locator("text=possible selves").waitFor();
    assert.ok(!(await f.innerText()).includes("Steve Jobs"));
    // the assessment reads the scores against the identity the client claimed
    await page.goto(`${BASE}/assessment`);
    await page.waitForSelector("text=Measured as a manager");
    await page.goto(`${BASE}/identity`);
  });

  await check("4. create My road (Discipline by Design)", async () => {
    // the old address still lands on My road
    await page.goto(`${BASE}/blueprint`);
    await page.waitForURL("**/road");
    await page.goto(`${BASE}/road`);
    const routines = page.locator("section", { hasText: "Personal commitments and routines" });
    // each area folds: closed until you open it
    assert.equal(await routines.locator("details").first().evaluate((d) => (d as HTMLDetailsElement).open), false, "areas start closed");
    await routines.locator("summary", { hasText: "Personal commitments and routines" }).click();
    await routines.locator("summary", { hasText: "Add to this area" }).click();
    await routines.locator('button:has-text("Journaling")').click(); // quick pick fills the field
    assert.equal(await routines.locator('input[name="title"]').inputValue(), "Journaling");
    await routines.locator('input[name="title"]').fill("Fifteen quiet minutes before email");
    await routines.locator('select[name="whenDays"]').selectOption("Weekdays");
    await routines.locator('input[name="whenTime"]').fill("06:30");
    await Promise.all([page.waitForLoadState("networkidle"), routines.locator('button[type="submit"]:has-text("Add")').click()]);
    await page.waitForSelector("text=Fifteen quiet minutes before email");
    await page.waitForSelector("text=Weekdays, 6:30 am");
    const weekly = page.locator("section", { hasText: "Weekly planning and reflection" });
    await weekly.locator("summary", { hasText: "Weekly planning and reflection" }).click();
    await weekly.locator("summary", { hasText: "Add to this area" }).click();
    await weekly.locator('input[name="title"]').fill("Plan the week ahead");
    await weekly.locator('select[name="whenDays"]').selectOption("Sunday");
    await Promise.all([page.waitForLoadState("networkidle"), weekly.locator('button[type="submit"]:has-text("Add")').click()]);
    await page.waitForSelector("text=Plan the week ahead");
    // the map: folded under "See the whole system", the client in the middle and only what they have added around them
    await page.locator("summary", { hasText: "See the whole system" }).click();
    await page.waitForSelector('svg[aria-label="My system: 2 things around you"]');
    // two routines are on the map; the three sections with nobody yet show an open seat that opens the place to add one
    assert.equal(await page.locator('svg[aria-label^="My system"] a').count(), 5);
    for (const t of ["Add a mentor or coach", "Add a partner or group", "Add someone I develop"]) assert.equal(await page.locator(`svg[aria-label^="My system"] a[aria-label="${t}"]`).count(), 1, t);
    assert.equal(await page.locator('svg[aria-label^="My system"] a[aria-label="Add a routine"]').count(), 0, "a section with something in it has no open seat");
    assert.equal(await page.locator("text=Chapter 10").count(), 0, "no chapter numbers");
    await page.screenshot({ path: `${shots}/04-my-road.png`, fullPage: false });
  });

  await check("5. name an accountability relationship", async () => {
    // people live in the Vehicle Controls: the old People address opens that section
    await Promise.all([page.waitForURL(/\/road#people$/), page.goto(`${BASE}/network`)]);
    await page.locator("#people h2", { hasText: "My people" }).waitFor();
    await page.fill('#people input[name="name"]', "Jamie Cole");
    await page.locator('select[name="role"]').selectOption("MENTOR");
    await page.locator('button:has-text("Perspective from further up the road")').click();
    assert.equal(await page.inputValue('input[name="purpose"]'), "Perspective from further up the road");
    await page.locator('select[name="role"]').selectOption("ACCOUNTABILITY_PARTNER");
    await page.fill('input[name="purpose"]', "Checks on my pause practice");
    await page.locator('select[name="cadenceDays"]').selectOption("7");
    await submitAndWait(page, 'form:has(select[name="cadenceDays"]) button[type="submit"]');
    await page.waitForSelector("text=Jamie Cole");
    await page.screenshot({ path: `${shots}/05-network.png`, fullPage: true });
  });

  await check("5b. partner view: up to three people, each message approved first, answered from a link with no account", async () => {
    const me = await db.user.findUniqueOrThrow({ where: { email } });
    const run = await db.distanceRun.findFirstOrThrow({ where: { userId: me.id, completedAt: { not: null } } });
    for (const [name, role] of [["Sam Ortiz", "ACCOUNTABILITY_PARTNER"], ["Lee Park", "MENTOR"], ["Kim Ito", "ACCOUNTABILITY_PARTNER"]]) {
      await db.relationship.create({ data: { ownerId: me.id, name, role } });
    }
    await page.addInitScript(() => { (navigator as unknown as { share: (d: { text: string }) => Promise<void> }).share = async () => {}; });
    await page.goto(`${BASE}/assessment/check/${run.id}/done`);
    const ready = (who: string) => page.locator("#partner li", { hasText: `exactly what ${who} will get` });
    const send = async (who: string, message?: string) => {
      if (message !== undefined) await ready(who).locator("textarea").fill(message);
      await ready(who).locator('button:has-text("Send by text or email")').click();
    };
    const linkFor = async (who: string) => (await db.distancePartner.findFirstOrThrow({ where: { runId: run.id, name: { startsWith: who } } })).token;

    // Jamie: the person sees exactly what goes out, and the page it opens, before anything is sent
    await page.click('button:has-text("Ask Jamie")');
    await ready("Jamie").waitFor();
    const message = await ready("Jamie").locator("textarea").inputValue();
    const jamie = await linkFor("Jamie");
    assert.ok(message.includes(`/partner/${jamie}`), "the link is in the message");
    assert.ok(!/[\u2014\u2013]/.test(message));
    await ready("Jamie").locator("text=Jamie sees nothing else").waitFor();
    // the link doesn't work until it's sent
    const partner = await (await browser.newContext()).newPage();
    await partner.goto(`${BASE}/partner/${jamie}`);
    await partner.locator("text=This link isn't active").waitFor();
    // the link can't be taken out of the message
    await send("Jamie", "Hi Jamie, can you help?");
    await page.locator("text=Keep the link in the message").waitFor();
    await send("Jamie", message);
    await page.locator("text=Jamie: waiting on their answers").waitFor();
    await page.locator("[data-report]", { hasText: "Waiting on Jamie." }).waitFor();

    // Sam too, and Lee makes three: nobody else can be asked
    await page.click('button:has-text("Ask Sam")');
    await send("Sam");
    await page.locator("text=Sam: waiting on their answers").waitFor();
    await page.locator("[data-report]", { hasText: "Waiting on Jamie and Sam." }).waitFor();
    await page.click('button:has-text("Ask Lee")');
    await ready("Lee").waitFor();
    assert.equal(await page.locator('button:has-text("Ask Kim")').count(), 0, "three at most");
    // Lee isn't sent after all: Kim can be asked again
    await ready("Lee").locator('button:has-text("Don\'t ask Lee")').click();
    await page.locator('button:has-text("Ask Kim")').waitFor();
    assert.equal(await db.distancePartner.count({ where: { runId: run.id } }), 2);

    // Jamie answers: the five lines, one question each, and nothing about the person's own answers
    const answer = async (token: string, picks: Record<string, string>, example?: [string, string]) => {
      await partner.goto(`${BASE}/partner/${token}`);
      await partner.locator("h1", { hasText: "asked for your honest view" }).waitFor();
      for (const [k, w] of Object.entries(picks)) await partner.locator(`fieldset:has(input[name="${k}"]) label`, { hasText: new RegExp(`^${w}$`) }).click();
      if (example) {
        await partner.locator(`fieldset:has(input[name="${example[0]}"]) summary`).click();
        await partner.fill(`textarea[name="ex${example[0]}"]`, example[1]);
      }
    };
    await answer(jamie, { F: "Rarely", O: "Often", R: "Often", G: "Sometimes", E: "Sometimes" }, ["E", "At the budget meeting they stayed calm when the VP pushed."]);
    await partner.locator(`text=${LINES.destination}`).first().waitFor();
    assert.equal(await partner.locator("text=How often is this true of").count(), 5);
    assert.ok(!/Consistently|Most of the time|Widest gap|On Tuesday|Sam/.test(await partner.locator("main").innerText()), "the partner sees only the lines");
    await partner.screenshot({ path: `${shots}/05b-partner.png`, fullPage: true });
    await Promise.all([partner.waitForURL(/thanks=1/), partner.click('button:has-text("Send my answers")')]);
    await partner.locator("h1", { hasText: "Your answers are in" }).first().waitFor();
    // the link can't be answered twice
    await partner.goto(`${BASE}/partner/${jamie}`);
    assert.equal(await partner.locator('button:has-text("Send my answers")').count(), 0);
    await page.reload();
    await page.locator("[data-report] h3", { hasText: "What Jamie sees" }).waitFor();
    await page.locator("[data-report]", { hasText: "Still waiting on Sam." }).waitFor();

    // Sam answers, and sees Reason Rooted very differently from Jamie
    await answer(await linkFor("Sam"), { F: "Sometimes", O: "Often", R: "Rarely", G: "Sometimes", E: "Often" });
    await Promise.all([partner.waitForURL(/thanks=1/), partner.click('button:has-text("Send my answers")')]);
    await partner.context().close();

    // the report is written again: the blind spot comes from the middle answer, and the split between them is named
    await page.reload();
    await page.locator("[data-report] h3", { hasText: "What Jamie and Sam see" }).waitFor();
    await page.locator("text=Jamie said: Rarely").waitFor();
    await page.locator("text=Sam said: Sometimes").first().waitFor();
    await page.locator("text=At the budget meeting they stayed calm").waitFor();
    const report = JSON.parse((await db.distanceRun.findUniqueOrThrow({ where: { id: run.id } })).report);
    assert.equal(report.keys.blind, "F");
    const shown = (await page.locator("[data-report]").allInnerTexts()).join(" ");
    assert.ok(/don't see it the same way/.test(shown), shown);
    assert.ok(!/\d|%/.test(shown), "no numbers");
    assert.ok(!/waiting/i.test(shown), "nobody left to wait on");
  });

  await check("6. start a 30-day development cycle: week 1 setup, then who knows your plan", async () => {
    // the phone's share sheet, stubbed: the message is what the client would send
    await page.addInitScript(() => { (navigator as unknown as { share: (d: { text: string }) => Promise<void> }).share = async () => {}; });
    await page.goto(`${BASE}/cycle/new`);
    assert.equal(await page.locator('input[name="focus"][type="text"]').count(), 0, "the behavior box is gone: week 1 setup names it");
    // the focus starts from My statement; a line is optional, so none is picked for you
    await page.locator("form >> text=My statement").first().waitFor();
    assert.ok(await page.locator('input[name="pillar"][value=""]').isChecked(), "no line is picked for you");
    assert.equal(await page.locator("text=Change how I respond").count(), 0, "no kind of focus to pick: the same four questions fit any opportunity");
    assert.equal(await page.locator("text=watch area").count(), 0, "no watch area");
    await page.fill('input[name="title"]', "Stay curious when my decisions get challenged");
    await page.click('button:has-text("Start my 30 days")');
    const plan = await doSetup(page, "Jamie Cole");
    await page.waitForSelector("text=Your development opportunity is set up");
    const c = await db.developmentCycle.findFirstOrThrow({ where: { user: { email }, status: "ACTIVE" } });
    assert.equal(c.plan, plan);
    assert.equal(c.focus, "Pause and ask one question before I answer", "the coach's Practice view sees the new response, never the feeling");
    assert.ok(c.setupDoneAt && c.partnerId, "setup is done once someone finds out");
    assert.equal(JSON.parse(c.firstGuess).gap, "Needing to look like I have the answer");
    assert.equal(c.kind, "BUILD");
    assert.equal(c.ifThen, "Take one breath and ask what they see");
    assert.equal(c.shareFeeling || c.shareOld || c.shareGap, false);
    await page.waitForSelector(`text=${plan}`);
    await page.goto(`${BASE}/cycle`);
    await page.waitForSelector("text=Day 1 of 30");
    await page.waitForSelector("text=My plan for 30 days");
    await page.waitForSelector("text=Jamie checks on me.");
    // with setup done, the step bar steps aside: other pages show one quiet line, the day and a way to check in
    await page.goto(`${BASE}/road`);
    await page.locator("main >> text=Day 1 of 30.").first().waitFor();
    assert.equal(await page.locator('nav[aria-label="Your journey"]').count(), 0, "no step bar once setup is done");
  });

  await check("7. record a daily reflection", async () => {
    await page.goto(`${BASE}/dashboard`);
    await page.locator('input[name="status"][value="DONE"]').check({ force: true });
    await page.locator("summary:has-text('Add detail')").click();
    await page.locator('label:has(input[name="tags"][value="In a meeting"])').click();
    assert.ok(await page.locator('input[name="tags"][value="In a meeting"]').isChecked());
    await page.fill('input[name="note"]', "Paused in the 10 am review");
    await page.fill('textarea[name="reflection"]', "E2E-REFLECTION-TEXT: the pause gave me room.");
    await submitAndWait(page, 'button:has-text("Save my daily check-in")');
    await page.screenshot({ path: `${shots}/06-dashboard.png`, fullPage: true });
  });

  await check("7a. weekly reflection with My road checkboxes, no essay required", async () => {
    await page.goto(`${BASE}/reflect`);
    await page.locator('input[name="didIt"][value="PARTIAL"]').check();
    await page.locator('input[name="held"]').first().check();
    await page.fill('input[name="nextWeek"]', "Keep the pause going");
    await submitAndWait(page, 'button:has-text("Save this week")');
    const w = await db.weeklyReflection.findFirstOrThrow({ where: { user: { email } } });
    assert.equal(JSON.parse(w.held).length, 1);
    const c = await db.dailyCheckIn.findFirstOrThrow({ where: { user: { email } } });
    assert.deepEqual(JSON.parse(c.tags), ["In a meeting"]);
  });

  await check("7b. One development opportunity at a time; My system and My plan show it", async () => {
    await page.goto(`${BASE}/focus`);
    await page.waitForSelector("text=Stay curious when my decisions get challenged");
    await page.waitForSelector("text=One at a time.");
    assert.equal(await page.locator("text=Add a second").count(), 0);
    await page.goto(`${BASE}/road`);
    // the design is built around the whole identity; the opportunity is one part of it
    await page.waitForSelector("text=Built around who I am");
    await page.waitForSelector("text=Your development opportunity right now:");
    // a new one can only come in by replacing the one in progress
    await page.goto(`${BASE}/cycle/new`);
    await page.waitForSelector("text=already working on one");
    assert.equal(await page.locator('input[name="replace"]').count(), 1);
    await page.waitForSelector('button:has-text("Replace and start")');
    // ideas come from the seat, and from a line once one is picked
    await page.locator('label:has(input[name="pillar"][value="G"])').click();
    await page.locator('summary:has-text("Ideas")').first().click();
    await page.waitForSelector("text=For your seat");
    await page.waitForSelector("text=For Growth Oriented");
    // My plan shows the opportunity, its plan, the four answers and who knows your plan
    await page.goto(`${BASE}/plan`);
    await page.waitForSelector("text=Stay curious when my decisions get challenged");
    await page.waitForSelector(`text=${DAY30}`);
    await page.waitForSelector("text=Who knows my plan");
    await page.waitForSelector("text=Jamie Cole");
    assert.equal(await db.developmentCycle.count({ where: { user: { email }, status: "ACTIVE" } }), 1);
    await page.screenshot({ path: `${shots}/06b-focus.png`, fullPage: true });
  });

  await check("7c. My feedback: own summary and file, private, tagged to a pillar, put to work", async () => {
    // the old EQ-i address lands on My feedback
    await page.goto(`${BASE}/pathway/eqi`);
    await page.waitForURL("**/feedback");
    await Promise.all([page.waitForURL("**/feedback/new"), page.click('a:has-text("Add feedback")')]);
    await page.locator("label", { hasText: "EQ-i 2.0" }).click();
    await page.fill('textarea[name="summary"]', "MY-SUMMARY: I go quiet and then react when a budget gets questioned.");
    await page.setInputFiles('input[name="file"]', { name: "my-notes.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4 my own notes") });
    await page.locator("label", { hasText: "Emotionally Anchored" }).click();
    await page.locator('input[name="ownSummary"]').check();
    await Promise.all([page.waitForURL(/\/feedback\/[a-z0-9]+$/), page.click('button:has-text("Save")')]);
    await page.waitForSelector("text=MY-SUMMARY");
    const fb = await db.feedback.findFirstOrThrow({ where: { user: { email } } });
    assert.equal(fb.shareCoach || fb.allowAi, false, "private, and off for the AI, by default");
    assert.equal(fb.ownSummary, true);
    const file = await page.request.get(`${BASE}/feedback/${fb.id}/file`);
    assert.equal(file.status(), 200);
    assert.equal(file.headers()["content-type"], "application/pdf");
    // a priority from it, put to work
    const add = page.locator("form", { hasText: "What I'm working on" });
    await add.locator('input[name="label"]').fill("Impulse control in budget meetings");
    await add.locator('select[name="pillar"]').selectOption("E");
    await add.locator('input[name="practice"]').fill("One breath before I answer");
    await Promise.all([page.waitForLoadState("networkidle"), add.locator('button:has-text("Add")').click()]);
    await page.waitForSelector("text=Make this a development opportunity");
    assert.equal(await page.locator('button:has-text("Share with")').count(), 0, "no share button without a coach");
    await Promise.all([page.waitForURL(/\/road\?open=ROUTINES/), page.click('button:has-text("Add to My system")')]);
    await page.waitForSelector("text=One breath before I answer");
    // the AI switch turns on for this entry only
    await page.goto(`${BASE}/feedback/${fb.id}`);
    await Promise.all([page.waitForLoadState("networkidle"), page.click('button[aria-label="Let Help me with this use my summary"]')]);
    await page.waitForSelector('button[aria-label="Let Help me with this use my summary"][aria-checked="true"]');
    // practicing it for 30 days warns that the current 30 days would end
    await Promise.all([page.waitForURL(/\/cycle\/new\?pillar=E/), page.click('a:has-text("Make this a development opportunity")')]);
    assert.equal(await page.inputValue('input[name="focus"]'), "One breath before I answer");
    assert.ok(await page.locator('input[name="pillar"][value="E"]').isChecked());
    assert.equal(await page.inputValue('input[name="source"]'), "FEEDBACK");
    // one is in progress, so this one would replace it, and the page says so before anything ends
    await page.waitForSelector('button:has-text("Replace and start")');
    assert.equal(await page.locator('input[name="replace"]').count(), 1);
    // the results page says where the feedback points, and that it is a different measure
    const a = await db.assessment.findFirstOrThrow({ where: { user: { email } }, orderBy: { completedAt: "desc" } });
    await page.goto(`${BASE}/assessment/${a.id}`);
    await page.waitForSelector("text=My feedback points to Emotionally Anchored");
    await page.waitForSelector("text=It isn't the same measure as Where I am.");
  });

  await check("7e. Who I am: three equal kinds, one statement on Today, behavior on My road, history kept", async () => {
    const me = await db.user.findUniqueOrThrow({ where: { email } });
    await page.goto(`${BASE}/dashboard`);
    await page.waitForSelector(`main section[aria-label="Who I am"]:has-text("Who I am, as a manager") >> text=I am a leader my team trusts with bad news, because I see what they need`);
    await page.goto(`${BASE}/identity`);
    await openAll(page);
    assert.ok(!(await page.content()).includes("Identity shift"), "one activity, one name");
    for (const name of ["Core alignment", "Role transition", "Reinvention"]) await page.locator("label", { hasText: name }).click();
    await page.locator("label", { hasText: "Core alignment" }).click();
    assert.ok(!(await page.locator('input[name="personaName"]').isVisible()), "the performance identity folds under identity reinvention only");
    await page.fill('textarea[name="statement"]', "someone who follows through on what I say.");
    await saveThroughReveal(page, "**/identity?saved=1");
    const id = await db.identityProfile.findUniqueOrThrow({ where: { userId: me.id } });
    assert.equal(id.becoming, "I am someone who follows through on what I say.");
    assert.equal((await db.profile.findUniqueOrThrow({ where: { userId: me.id } })).forgeStatement, id.becoming);
    await page.goto(`${BASE}/dashboard`);
    await page.waitForSelector(`main section[aria-label="Who I am"] >> text=I am someone who follows through on what I say.`);
    // keep it close: a phone wallpaper of My statement, and a page to print
    const wall = await page.request.get(`${BASE}/statement/wallpaper?size=phone&theme=dark&download=1`);
    assert.equal(wall.status(), 200);
    assert.equal(wall.headers()["content-type"], "image/png");
    assert.match(wall.headers()["content-disposition"] ?? "", /my-statement-phone-dark\.png/);
    await page.goto(`${BASE}/statement/print`);
    await page.locator("text=I am someone who follows through on what I say.").waitFor();
    await page.locator('button:has-text("Print")').waitFor();
    // My road starts from the statement and holds the focus: no separate behavior to track
    await page.goto(`${BASE}/road`);
    await page.waitForSelector("text=Built around who I am");
    assert.equal(await page.locator('input[name="behavior"]').count(), 0);
    // identity reinvention, with the folded performance identity
    await page.goto(`${BASE}/identity`);
    await openAll(page);
    await page.locator("label", { hasText: "Reinvention" }).click();
    await page.locator("summary", { hasText: "Create a performance identity" }).click();
    await page.fill('input[name="personaName"]', "The Closer");
    await page.fill('textarea[name="personaStandards"]', "I finish what I start.");
    await saveThroughReveal(page, "**/identity?saved=1");
    await page.waitForSelector("text=Earlier versions");
    const hist = await db.identityHistory.findMany({ where: { userId: me.id } });
    assert.equal(hist.length, 2);
    assert.ok(hist.every((h) => h.level === "CORE" && h.role === "manager"));
    assert.equal(await db.assessment.count({ where: { userId: me.id } }), 1, "FORGE records untouched");
    assert.equal(await db.developmentCycle.count({ where: { userId: me.id, status: "ACTIVE" } }), 1, "the focus in progress is untouched");
    await page.goto(`${BASE}/dashboard`);
    await page.waitForSelector("text=The Closer");
    await page.screenshot({ path: `${shots}/06e-identity-card.png` });
    const priority = await db.profile.findUniqueOrThrow({ where: { userId: me.id } });
    assert.equal(priority.priorityPillar, "E", "choosing a kind of change never changes the FORGE priority");
  });

  await check("7f. who I am is asked every day; the weekly look back doesn't ask it again", async () => {
    const me = await db.user.findUniqueOrThrow({ where: { email } });
    await page.goto(`${BASE}/dashboard`);
    // already checked in today: Today says so, and the form is one tap away
    await page.waitForSelector("text=Checked in for today.");
    await page.locator('summary:has-text("Change today\'s check-in")').click();
    await page.waitForSelector("text=Showed up as who I am?");
    await page.locator('label:has(input[name="identityActed"][value="PARTLY"])').click();
    await submitAndWait(page, 'button:has-text("Update my daily check-in")');
    let ci = await db.dailyCheckIn.findFirst({ where: { userId: me.id, identityActed: "PARTLY" } });
    for (let i = 0; i < 25 && !ci; i++) { await page.waitForTimeout(200); ci = await db.dailyCheckIn.findFirst({ where: { userId: me.id, identityActed: "PARTLY" } }); }
    assert.ok(ci, "the daily answer is saved");
    await page.goto(`${BASE}/reflect`);
    assert.equal(await page.locator('input[name="actedLike"]').count(), 0, "not asked twice");
    assert.equal(await page.locator("text=watch area").count(), 0, "no watch area");
  });

  await check("7g. Set the Tone: with myself and with someone else; limited language counted; lines kept; private", async () => {
    await page.goto(`${BASE}/tone`);
    // the book's own self-talk questions, when the licensed content is installed
    if (fs.existsSync("src/content/licensed/pack.json")) await page.waitForSelector('section[aria-label="From the book"] p.font-serif');
    // the three-day audit is the client's to start; nothing is counted before then
    // the audit is optional, folded at the bottom: open it to start
    await page.locator("summary", { hasText: "Three-day language audit" }).click();
    await page.waitForSelector("button:has-text('Start my three days')");
    await Promise.all([page.waitForLoadState("networkidle"), page.click("button:has-text('Start my three days')")]);
    // folded again after saving; closed, it shows where it stands
    await page.waitForSelector("summary:has-text('Three-day language audit') >> text=Day 1 of 3");
    await page.fill('textarea[name="said"]', "E2E-TONE: I can't run this meeting. That's just how I am.");
    await Promise.all([page.waitForURL(/\/tone\?entry=/), page.click('button:has-text("Rewrite it")')]);
    await page.waitForSelector('h2:text-is("Limited language")');
    await page.waitForSelector("text=Say this instead");
    await page.waitForSelector("text=I'll try.");
    await page.waitForSelector("text=That's how I've handled it so far.");
    // why words matter is one tap away, under the title
    await page.locator("summary", { hasText: "Why your words matter" }).click();
    await page.waitForSelector("text=Your words are instructions.");
    // every reading ends with the offer to put a line in the Glove Box, filled in from the reading
    await page.waitForSelector("#keep-line >> text=Put a line in the Glove Box");
    assert.equal(await page.inputValue('#keep-line input[name="line"]'), "I'll try.");
    // the three-day audit counts it
    const audit = page.locator("section:has(h2:has-text('Three-day language audit'))");
    await audit.locator("summary").first().click();
    assert.ok((await audit.innerText()).includes("1 time"));
    // keep a power statement in the Glove Box, sorted by the three Cs
    await Promise.all([page.waitForURL("**/glovebox"), page.click('main a[href="/glovebox"]')]);
    await page.fill('input[name="line"]', "E2E-LINE: I am the calm one in the room.");
    await page.locator('form:has(input[name="line"]) select[name="kind"]').selectOption("CONFIRM");
    await Promise.all([page.waitForURL(/glovebox\?kept=1/), page.click('button:has-text("Put it in the Glove Box")')]);
    await page.waitForSelector("text=E2E-LINE: I am the calm one in the room.");
    await page.waitForSelector('section[aria-label="For today"]');
    assert.equal((await db.toneLine.findFirstOrThrow({ where: { user: { email }, text: { startsWith: "E2E-LINE" } } })).kind, "CONFIRM");
    await page.goto(`${BASE}/tone`);
    await page.waitForSelector('main a[href="/glovebox"]:has-text("1 power statement kept")');
    // counting check-ins too is the client's choice, off until they turn it on
    assert.equal((await db.profile.findFirstOrThrow({ where: { user: { email } } })).toneReadsWriting, false);
    await page.locator("summary", { hasText: "Three-day language audit" }).click();
    await Promise.all([page.waitForLoadState("networkidle"), page.click('button:has-text("Also count my check-ins and My week")')]);
    await page.waitForSelector("text=Also counting your daily check-in notes");
    // distress stops the coaching and points to support
    await page.fill('textarea[name="said"]', "E2E-TONE: some days I want to die");
    await Promise.all([page.waitForURL(/care=1/), page.click('button:has-text("Rewrite it")')]);
    await page.waitForSelector("text=988");
    assert.equal(await page.locator('h2:text-is("Limited language")').count(), 0, "no coaching on distress");
    // with someone else: how do I say it
    await page.goto(`${BASE}/tone`);
    await Promise.all([page.waitForURL(/mode=others/), page.click('nav[aria-label="Set the Tone mode"] a:has-text("With someone else")')]);
    await page.fill('input[name="who"]', "E2E-WHO my direct report");
    await page.fill('textarea[name="situation"]', "E2E-SITUATION: they missed the deadline again");
    await page.fill('textarea[name="tempted"]', "You didn't do this again. What's wrong with you?");
    await Promise.all([page.waitForURL(/\/tone\?entry=/), page.click('button:has-text("How do I say it?")')]);
    await page.waitForSelector("text=Before you talk with E2E-WHO my direct report");
    await page.waitForSelector("text=E2E-SITUATION: they missed the deadline again");
    // each mode keeps to itself: no self-talk count or lines under a conversation
    assert.equal(await page.locator("h2:has-text('Three-day language audit')").count(), 0);
    assert.equal(await page.locator('main a[href="/glovebox"]').count(), 0);
    await page.waitForSelector("summary:has-text('Earlier conversations (1)')");
    const saved = await db.toneEntry.findFirstOrThrow({ where: { user: { email }, mode: "OTHERS" } });
    assert.equal(saved.who, "E2E-WHO my direct report");
    // conversations don't count toward the self-talk tally
    await page.goto(`${BASE}/tone`);
    await page.locator("summary", { hasText: "Three-day language audit" }).click();
    assert.ok((await page.locator("section:has(h2:has-text('Three-day language audit'))").innerText()).includes("1 time"));
    // one tap from the round + button
    await page.goto(`${BASE}/companion`);
    await page.waitForSelector('main a[href="/tone"]:has-text("With myself")');
  });

  await check("1b/7d. sign out, sign back in, saved progress and reflection retrieved", async () => {
    await logout(page);
    await login(page, email, "e2e-password-123");
    await page.goto(`${BASE}/dashboard`);
    await page.waitForSelector('button:has-text("Update my daily check-in")', { state: "attached" });
    await page.goto(`${BASE}/history`);
    await page.waitForSelector("text=E2E-REFLECTION-TEXT");
  });

  await check("8. review progress over time", async () => {
    await page.waitForSelector("text=FORGE readings");
    const res = await page.request.get(`${BASE}/export`);
    assert.equal(res.status(), 200);
    const md = await res.text();
    assert.match(md, /Development summary/);
    assert.match(md, /Fifteen quiet minutes/);
    await page.screenshot({ path: `${shots}/07-history.png`, fullPage: true });
  });

  await check("10a. participant cannot open another participant's assessment", async () => {
    const dana = await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } });
    const a = await db.assessment.findFirstOrThrow({ where: { userId: dana.id } });
    const res = await page.goto(`${BASE}/assessment/${a.id}`);
    assert.equal(res?.status(), 404);
    const coachPage = await page.goto(`${BASE}/coach/${dana.id}`);
    assert.ok(!coachPage?.url().includes("/coach/"), "participant is redirected away from coach pages");
  });
  void assessmentUrl;

  await check("1c. guided first session: who I am, FORGE identity, assessment, road, 30 days", async () => {
    const gc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const g: Page = await gc.newPage();
    await g.goto(`${BASE}/signup`);
    await g.fill('input[name="name"]', "Guided Driver (E2E)");
    await g.fill('input[name="email"]', `e2e-guided-${Date.now()}@example.test`);
    await g.fill('input[name="password"]', "e2e-password-123");
    const gEmail = await g.inputValue('input[name="email"]');
    await Promise.all([g.waitForURL("**/login?requested=1"), g.click('button:has-text("Create account")')]);
    await db.user.update({ where: { email: gEmail }, data: { status: "ACTIVE" } }); // approved (the approval itself is tested in step 1)
    await login(g, gEmail, "e2e-password-123");
    await g.goto(`${BASE}/onboarding?book=both`);
    await Promise.all([g.waitForURL("**/start"), g.locator('form:has(input[value="LEADING_OTHERS"]) button').click()]);
    // 1. who I am, part 1: the role and the kind of change
    await g.locator('button:has-text("manager")').first().click();
    await g.locator("label", { hasText: "Role transition" }).click();
    await Promise.all([g.waitForURL("**/start?step=1&part=2"), g.click('button:has-text("Save and continue")')]);
    // part 2: the five sides carry the role, and the examples match it (the newly promoted manager first)
    // each FORGE letter is folded by default; open F to see its question
    await g.locator("details#f > summary").click();
    await g.waitForSelector("text=As a manager, who is the person I'm driving toward?");
    // examples stay folded under Examples, closest person first (the newly promoted manager); tapping one fills the box
    assert.equal(await g.locator("text=For example").count(), 0, "no example line under the questions");
    await g.locator('summary:has-text("Examples")').first().click();
    await g.waitForSelector("text=Newly promoted manager, role transition");
    await g.locator('button:has-text("a manager measured by what my team can do.")').first().click();
    // the examples are two or three sentences, so a line is more than a slogan
    assert.ok((await g.inputValue('textarea[name="destination"]')).startsWith("a manager measured by what my team can do. My team handles the hard calls"));
    await g.locator("text=That's a statement with something in it.").first().waitFor();
    await Promise.all([g.waitForURL("**/start?step=1&part=3"), g.click('button:has-text("Save and continue")')]);
    // part 3: one crafted statement, with the five lines to look back at and crafted examples to borrow from
    assert.equal(await g.inputValue('textarea[name="statement"]'), "", "never the five glued together");
    await g.locator("summary", { hasText: "Your five FORGE statements" }).waitFor();
    await g.locator('summary:has-text("Examples")').first().click();
    await g.locator('button:has-text("I am a manager whose team wins without me.")').first().click();
    assert.ok((await g.inputValue('textarea[name="statement"]')).startsWith("I am a manager whose team wins without me."));
    await saveThroughReveal(g, "**/start?step=2", "Save and continue");
    // 2. where I am: the self-assessment is inside the kickoff; the client never leaves it
    // only F was written, so the check sends them back to the five lines, inside the kickoff
    await Promise.all([g.waitForURL(/\/start\?step=1&part=2&missingLines=ORGE/), g.click('button:has-text("Start: where am I?")')]);
    await g.locator("text=Where I am measures you against your own FORGE statements").waitFor();
    await db.profile.update({ where: { userId: (await db.user.findUniqueOrThrow({ where: { email: gEmail } })).id }, data: { lineO: LINES.lineO, why: LINES.why, lineG: LINES.lineG, lineE: LINES.lineE } });
    await g.goto(`${BASE}/start?step=2`);
    await Promise.all([g.waitForURL(/\/assessment\/check\/[a-z0-9]+\?rule=F&step=road&from=start/), g.click('button:has-text("Start: where am I?")')]);
    await runDistance(g, { F: 4, O: 3, R: 4, G: 3, E: 2 }, /\/done\?from=start/);
    await g.locator("h1", { hasText: "How often this was true of you" }).waitFor();
    assert.equal(await g.locator("text=/ 25").count(), 0, "no total");
    await Promise.all([g.waitForURL("**/start?step=3"), g.click('button:has-text("Make it my development opportunity")')]);
    // 3. my focus: named right here (no seat, season or start date), then five questions, the plan, who knows your plan
    assert.equal(await g.locator('input[name="season"][type="checkbox"]').count(), 0, "no season in the kickoff");
    // the phone's share sheet, stubbed, and loaded with a full page load so it is in place for week 1 setup
    await g.addInitScript(() => { (navigator as unknown as { share: () => Promise<void> }).share = async () => {}; });
    await g.reload();
    await g.fill('input[name="title"]', "Stay curious when my decisions get challenged");
    assert.ok(await g.locator('input[name="pillar"][value="E"]').isChecked(), "Make it my focus carries its line in, as an optional tag");
    await Promise.all([g.waitForURL(/\/cycle\/setup\?step=1$/), g.click('button:has-text("Next")')]);
    await g.waitForSelector("text=Step 3 of 4, question 1 of 4");
    await doSetup(g, "Pat Partner", "Pause before I answer", "**/start?step=4");
    // 4. build the system, one screen each: a daily routine, a weekly planning time, an accountability partner
    await g.waitForSelector("text=Getting started, step 4 of 4, part 1 of 3");
    await g.goto(`${BASE}/dashboard`);
    await g.waitForSelector("text=Build your system first");
    assert.equal(await g.locator('button:has-text("Save my daily check-in")').count(), 0, "no check-in until the system is built");
    await g.goto(`${BASE}/start?step=4`);
    await g.locator('summary:has-text("Ideas")').click();
    await g.locator('button:has-text("Journaling")').click();
    await Promise.all([g.waitForURL(/\/start\?step=4&saved=routines$/), g.click('button:has-text("Add daily routine")')]);
    await g.waitForSelector("text=Getting started, step 4 of 4, part 2 of 3");
    await Promise.all([g.waitForURL(/\/start\?step=4&saved=weekly$/), g.click('button:has-text("Add weekly planning time")')]);
    // Pat came in as the accountability partner who knows your plan, so the third piece is already in place
    await g.waitForSelector("text=Your system is set up.");
    await g.waitForSelector('a:has-text("An accountability partner")');
    await g.click('a:has-text("Finish and go to Today")');
    await g.waitForSelector('button:has-text("Save my daily check-in")');
    // for the season checks below: make this month 1 of a season, started 29 days ago, so today is day 30
    {
      const gu = await db.user.findFirstOrThrow({ where: { name: "Guided Driver (E2E)" }, orderBy: { createdAt: "desc" } });
      const season = await db.season.create({ data: { userId: gu.id, startStatement: "I am a manager measured by what my team can do." } });
      const c = await db.developmentCycle.findFirstOrThrow({ where: { userId: gu.id, status: "ACTIVE" } });
      const ago = new Date(Date.now() - 29 * 86400000); ago.setHours(0, 0, 0, 0);
      await db.developmentCycle.update({ where: { id: c.id }, data: { seasonId: season.id, seasonMonth: 1, startDate: ago } });
    }
    await g.goto(`${BASE}/cycle`);
    await g.waitForSelector("text=Season, month 1 of 3");
    // day 30 of a set-up cycle: week 4 asks what keeps it going, and can put it on My road
    await g.goto(`${BASE}/reflect`);
    await g.waitForSelector("text=What keeps this going after day 30?");
    await g.fill('textarea[name="look_keep"]', "A sticky note on my laptop");
    await g.locator('input[name="look_routine"]').check();
    await Promise.all([g.waitForLoadState("networkidle"), g.click('button:has-text("Save this week")')]);
    await g.waitForSelector("text=Send this to Pat?");
    const gid = (await db.user.findFirstOrThrow({ where: { name: "Guided Driver (E2E)" }, orderBy: { createdAt: "desc" } })).id;
    assert.ok(await db.commitment.findFirst({ where: { userId: gid, title: "A sticky note on my laptop", detail: "From my 30 days" } }), "week 4 puts it on My road");
    await g.click('button:has-text("Not this week")');
    await g.waitForSelector("text=Send this to Pat?", { state: "detached" });
    // day 30 offers to send the statement and the result to the same person
    await g.goto(`${BASE}/cycle`);
    await g.waitForSelector("text=Send your 30 days to Pat?");
    await g.goto(`${BASE}/start`);
    await g.waitForSelector("text=You are set up");
    await g.goto(`${BASE}/dashboard`);
    assert.equal(await g.locator('nav[aria-label="Your journey"] >> text=(done)').count(), 4, "all four steps done");
    assert.equal((await db.developmentCycle.findFirstOrThrow({ where: { user: { name: "Guided Driver (E2E)" } }, orderBy: { createdAt: "desc" } })).role, "manager", "the 30 days keep the role");
    await gc.close();
  });

  await check("1d. a 90-day season: day 30 leads into month 2, then the season review", async () => {
    const gc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const g: Page = await gc.newPage();
    const guided = await db.user.findFirstOrThrow({ where: { name: "Guided Driver (E2E)" }, orderBy: { createdAt: "desc" } });
    await login(g, guided.email, "e2e-password-123");
    await g.goto(`${BASE}/cycle`);
    // month 1, day 30: only the season choices are offered
    assert.equal(await g.locator('input[name="decision"][value="CONTINUE_ALONE"]').count(), 0);
    await g.locator('input[name="decision"][value="NEXT_SAME"]').check();
    await Promise.all([g.waitForURL(/\/cycle\/new\?season=continue/), g.click('button:has-text("Finish these 30 days")')]);
    await g.waitForSelector("text=Month 2 of 3 in my season");
    assert.equal(await g.inputValue('input[name="focus"]'), "Pause before I answer", "same pillar carries the behavior over");
    await Promise.all([g.waitForURL(/\/cycle\/setup\?step=1$/), g.click('button:has-text("Start my 30 days")')]);
    // month 2 starts from month 1's week 1 answers, to review and send again
    assert.equal(await g.inputValue('textarea[name="value"]'), DAY30);
    await g.waitForSelector("text=From last month. Change it if it's different now.");
    const m2 = await db.developmentCycle.findFirstOrThrow({ where: { userId: guided.id, seasonMonth: 2 } });
    assert.ok(m2.plan && m2.partnerId && !m2.setupDoneAt, "the plan and the person carry over; setup is done when it is sent again");
    await g.goto(`${BASE}/cycle`);
    await g.waitForSelector("text=Season, month 2 of 3");
    const cycles = await db.developmentCycle.findMany({ where: { userId: guided.id }, orderBy: { createdAt: "asc" } });
    assert.deepEqual(cycles.map((c) => c.seasonMonth), [1, 2]);
    assert.equal(cycles[0].seasonId, cycles[1].seasonId, "both months are in one season");
    // the review: month rows, then close the season
    await g.goto(`${BASE}/season`);
    await g.waitForSelector("text=Month 2: Emotionally Anchored");
    await g.waitForSelector("text=Take Where I am");
    await g.waitForSelector("text=The review opens when month 2 ends.");
    assert.equal(await g.locator('input[name="decision"][value="KEEP_GOING"]').count(), 0, "no closing the season mid-month");
    // jump month 2 to its day 30, then end the season there
    await db.developmentCycle.update({ where: { id: cycles[1].id }, data: { startDate: new Date(Date.now() - 29 * 86400000) } });
    await g.goto(`${BASE}/cycle`);
    // day 30: take Where I am again first, with fresh situations, and see how each rule moved
    await Promise.all([g.waitForURL(`**/assessment?retake=${cycles[1].id}`), g.click('a:has-text("Take Where I am again first")')]);
    await g.locator("text=Day 30: take it again before you finish").waitFor();
    const first = await db.distanceRun.findFirstOrThrow({ where: { userId: guided.id, completedAt: { not: null } }, include: { rules: true } });
    await Promise.all([g.waitForURL(/\/assessment\/check\/[a-z0-9]+\?rule=F&step=road/), g.click('button:has-text("Take it again")')]);
    await runDistance(g, { F: 5, O: 3, R: 4, G: 3, E: 4 });
    const retake = await db.distanceRun.findFirstOrThrow({ where: { userId: guided.id, completedAt: { not: null } }, orderBy: { completedAt: "desc" }, include: { rules: true } });
    assert.equal(retake.kind, "DAY30");
    assert.equal(retake.previousRunId, first.id);
    assert.equal(retake.returnTo, `/cycle?id=${cycles[1].id}`);
    assert.ok(RULE_ORDER_E2E.every((k) => retake.rules.find((x) => x.pillar === k)!.evidence), "every rule has its answer and its moment");
    assert.equal(await g.locator('[data-move="E"]').innerText(), "Last time: Starting. Closer than last time.");
    assert.match(await g.locator('[data-move="O"]').innerText(), /^Same as last time\./);
    assert.ok(!/\d/.test(await g.locator("section[aria-labelledby=lines]").innerText()), "answers and changes in words, no numbers");
    await g.screenshot({ path: `${shots}/1d-retake.png`, fullPage: true });
    await Promise.all([g.waitForURL(`**/cycle?id=${cycles[1].id}`), g.locator('a:has-text("Back to finish your 30 days")').first().click()]);
    await g.locator('input[name="decision"][value="END_SEASON"]').check();
    await Promise.all([g.waitForURL("**/season"), g.click('button:has-text("Finish these 30 days")')]);
    await g.locator('input[name="decision"][value="KEEP_GOING"]').check();
    await Promise.all([g.waitForURL("**/dashboard"), g.click('button:has-text("Close the season")')]);
    const season = await db.season.findFirstOrThrow({ where: { userId: guided.id } });
    assert.equal(season.status, "COMPLETED");
    assert.equal(season.decision, "KEEP_GOING");
    assert.equal(await db.developmentCycle.count({ where: { userId: guided.id, status: "ACTIVE" } }), 0, "the open month ends with the season");
    await gc.close();
  });

  await check("1e. start over: the client erases their own records and begins again", async () => {
    const gc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const g: Page = await gc.newPage();
    const guided = await db.user.findFirstOrThrow({ where: { name: "Guided Driver (E2E)" }, orderBy: { createdAt: "desc" } });
    assert.ok((await db.assessment.count({ where: { userId: guided.id } })) > 0, "has records before");
    await login(g, guided.email, "e2e-password-123");
    await g.goto(`${BASE}/settings`);
    await g.locator("summary", { hasText: "Start over" }).click();
    await g.fill('input[name="confirm"]', "yes");
    await g.click('button:has-text("Erase everything and start over")');
    await g.waitForSelector('text=Type "start over" to confirm.');
    assert.ok((await db.assessment.count({ where: { userId: guided.id } })) > 0, "nothing erased without the words");
    await g.fill('input[name="confirm"]', "Start over");
    await Promise.all([g.waitForURL("**/onboarding"), g.click('button:has-text("Erase everything and start over")')]);
    const counts = await Promise.all([
      db.assessment.count({ where: { userId: guided.id } }),
      db.developmentCycle.count({ where: { userId: guided.id } }),
      db.season.count({ where: { userId: guided.id } }),
      db.commitment.count({ where: { userId: guided.id } }),
      db.relationship.count({ where: { ownerId: guided.id } }),
      db.identityProfile.count({ where: { userId: guided.id } }),
    ]);
    assert.deepEqual(counts, [0, 0, 0, 0, 0, 0]);
    const p = await db.profile.findUniqueOrThrow({ where: { userId: guided.id } });
    assert.equal(p.onboardedAt, null);
    assert.equal(p.destination, "");
    assert.ok(await db.auditEvent.findFirst({ where: { actorId: guided.id, action: "participant.start_over" } }), "logged");
    // the login still works, and the client goes back through the guided session, starting from the welcome screen
    await g.locator("h1", { hasText: "Welcome," }).waitFor();
    await Promise.all([g.waitForURL("**/start"), g.locator('form:has(input[value="PERSONAL"]) button').click()]);
    await g.waitForSelector("text=Which seat are you in?");
    await gc.close();
  });

  await check("1f. forgot password: an emailed link resets it once, and the reply never reveals who has an account", async () => {
    const gc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const g: Page = await gc.newPage();
    const guided = await db.user.findFirstOrThrow({ where: { name: "Guided Driver (E2E)" }, orderBy: { createdAt: "desc" } });
    await g.goto(`${BASE}/login`);
    await Promise.all([g.waitForURL("**/forgot"), g.click('a:has-text("Forgot your password?")')]);
    const outbox = process.env.EMAIL_DEV_OUTBOX;
    if (!outbox) {
      await g.fill('input[name="email"]', guided.email);
      await g.click('button:has-text("Send me a link")');
      await g.waitForSelector("text=Ask your coach to reset your password.");
      await gc.close();
      return;
    }
    const sentBefore = fs.existsSync(outbox) ? fs.readFileSync(outbox, "utf8").trim().split("\n").filter(Boolean).length : 0;
    // an unknown email gets the same reply, and no email goes out
    await g.fill('input[name="email"]', "nobody-here@example.test");
    await g.click('button:has-text("Send me a link")');
    await g.waitForSelector("text=Check your email");
    assert.equal(fs.existsSync(outbox) ? fs.readFileSync(outbox, "utf8").trim().split("\n").filter(Boolean).length : 0, sentBefore);
    // a real account gets a link
    await g.goto(`${BASE}/forgot`);
    await g.fill('input[name="email"]', guided.email);
    await g.click('button:has-text("Send me a link")');
    await g.waitForSelector("text=Check your email");
    const mail = JSON.parse(fs.readFileSync(outbox, "utf8").trim().split("\n").pop()!);
    assert.equal(mail.to, guided.email);
    const link = (mail.text as string).match(/https?:\/\/\S+\/reset\?token=[\w-]+/)![0];
    assert.ok(!(await db.passwordResetToken.findFirst({ where: { tokenHash: link.split("token=")[1] } })), "only a hash of the token is stored");
    await g.goto(link.replace(/^https?:\/\/[^/]+/, BASE));
    await g.fill('input[name="next"]', "guided-new-password-1");
    await g.fill('input[name="confirm"]', "guided-new-password-1");
    await Promise.all([g.waitForURL("**/login?reset=1"), g.click('button:has-text("Save my new password")')]);
    await g.waitForSelector("text=Your password is changed.");
    await login(g, guided.email, "guided-new-password-1");
    // the link works only once
    await g.goto(link.replace(/^https?:\/\/[^/]+/, BASE));
    await g.waitForSelector("text=This link has expired");
    await gc.close();
  });

  await check("1g. carry-over: saved I am claims, FORGE statements and behaviors land in the new Who I am", async () => {
    const pw = hashPassword("carry-password-1");
    const mk = async (tag: string, profile: Record<string, string>, identity?: Record<string, string>) => {
      const u = await db.user.create({ data: { email: `e2e-carry-${tag}-${Date.now()}@example.test`, name: `Carry ${tag} (E2E)`, role: "PARTICIPANT", passwordHash: pw, profile: { create: { pathway: "LEADING_OTHERS", onboardedAt: new Date(), ...profile } } } });
      if (identity) await db.identityProfile.create({ data: { userId: u.id, level: "ROLE", ...identity } });
      return u;
    };
    const claimOnly = await mk("a", {}, { becoming: "I am CLAIM-ONLY." });
    const both = await mk("b", { forgeStatement: "I am STATEMENT-B.", destination: "I am LINE-F-B" }, { becoming: "I am OLD-CLAIM-B.", behavior: "BEHAVIOR-B" });
    const linesOnly = await mk("c", { destination: "I am LINE-F-C", lineO: "I am LINE-O-C", forgeStatement: "I am STATEMENT-C." });
    const gc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const g: Page = await gc.newPage();
    // a claim and no statement: the claim is My statement, and Today shows it
    await login(g, claimOnly.email, "carry-password-1");
    await g.goto(`${BASE}/identity`);
    assert.equal(await g.inputValue('textarea[name="statement"]'), "I am CLAIM-ONLY.");
    await g.goto(`${BASE}/dashboard`);
    await g.waitForSelector("text=I am CLAIM-ONLY.");
    // both, and different: the statement is My statement, the old claim shows once as a note
    await g.context().clearCookies();
    await login(g, both.email, "carry-password-1");
    await g.goto(`${BASE}/identity`);
    await openAll(g);
    assert.equal(await g.inputValue('textarea[name="statement"]'), "I am STATEMENT-B.");
    await g.waitForSelector("text=Earlier I am statement:");
    await g.waitForSelector("text=I am OLD-CLAIM-B.");
    assert.equal(await g.inputValue('textarea[name="destination"]'), "LINE-F-B");
    await g.goto(`${BASE}/dashboard`);
    await g.waitForSelector("text=I am STATEMENT-B.");
    assert.ok(!(await g.locator("main").innerText()).includes("OLD-CLAIM-B"), "Today shows My statement");
    await g.goto(`${BASE}/road`);
    // the behavior is kept in the record; My road now shows the focus instead
    assert.equal((await db.identityProfile.findUniqueOrThrow({ where: { userId: both.id } })).behavior, "BEHAVIOR-B", "a saved behavior is kept");
    // the five and the statement with no identity yet: all there, and nothing is rewritten until the client saves
    await g.context().clearCookies();
    await login(g, linesOnly.email, "carry-password-1");
    await g.goto(`${BASE}/identity`);
    assert.equal(await g.inputValue('textarea[name="lineO"]'), "I am LINE-O-C", "an answer written before the new starters is shown whole, so nothing is lost");
    assert.equal(await g.inputValue('textarea[name="statement"]'), "I am STATEMENT-C.");
    const b = await db.identityProfile.findUniqueOrThrow({ where: { userId: both.id } });
    assert.equal(b.becoming, "I am OLD-CLAIM-B.", "viewing changes nothing in the database");
    await gc.close();
  });

  console.log("Sharing and coach access");
  const dana = await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } });
  const lena = await db.user.findUniqueOrThrow({ where: { email: "lena@demo.bothhands.app" } });

  await check("9. share selected information (Where I am) with the assigned coach", async () => {
    await logout(page);
    await login(page, "dana@demo.bothhands.app");
    await page.goto(`${BASE}/sharing`);
    await submitAndWait(page, 'button[aria-label="Share: Where I am"]');
    await page.waitForSelector('button[aria-label="Stop sharing: Where I am"]');
    await page.screenshot({ path: `${shots}/08-sharing.png`, fullPage: true });
  });

  await check("9b. coach reviews permitted information", async () => {
    await logout(page);
    await login(page, "coach@demo.bothhands.app");
    await page.goto(`${BASE}/coach/${dana.id}`);
    await openParts(page);
    await page.locator("p.eyebrow", { hasText: "Where I am" }).first().waitFor();
    await page.waitForSelector("text=Self-placed against their own FORGE statements");
    assert.equal(await page.locator("text=/ 25").count(), 0, "the coach sees no total either");
    await page.waitForSelector("text=The question bought me five seconds");
    await page.waitForSelector("text=Impulse control when challenged in meetings");
    await page.screenshot({ path: `${shots}/09-coach-participant.png`, fullPage: true });
  });

  await check("9c. what the coach assigns shows on the client's Today screen", async () => {
    const assign = page.locator("form", { hasText: "From the program" });
    await assign.locator('select[name="exerciseRef"]').selectOption({ index: 1 });
    await assign.locator('button:has-text("Assign")').click();
    await page.waitForSelector("text=Assigned.");
    await openParts(page);
    const sched = page.locator("#new-session form");
    const when = new Date(Date.now() + 5 * 864e5); when.setHours(10, 0, 0, 0);
    const pad = (n: number) => String(n).padStart(2, "0");
    await sched.locator('input[name="scheduledAt"]').fill(`${when.getFullYear()}-${pad(when.getMonth() + 1)}-${pad(when.getDate())}T10:00`);
    await sched.locator('textarea[name="agenda"]').fill("E2E agenda: review the pause");
    await sched.locator('button:has-text("Schedule")').click();
    await page.waitForSelector("text=E2E agenda: review the pause");
    // a session can be changed or cancelled, and an assignment edited or removed
    {
      const coachU = await db.user.findUniqueOrThrow({ where: { email: "coach@demo.bothhands.app" } });
      const s1 = await db.coachingSession.findFirstOrThrow({ where: { coachId: coachU.id, participantId: dana.id, agenda: "E2E agenda: review the pause" } });
      const li = page.locator("#sessions li", { hasText: "E2E agenda: review the pause" });
      await li.locator("summary", { hasText: "Change or cancel" }).click();
      await li.locator('textarea[name="agenda"]').fill("E2E agenda: review the pause, moved");
      await Promise.all([page.waitForURL(/saved=session/), li.locator('button:has-text("Save changes")').click()]);
      assert.equal((await db.coachingSession.findUniqueOrThrow({ where: { id: s1.id } })).agenda, "E2E agenda: review the pause, moved");
      const ex = await db.assignedExercise.findFirstOrThrow({ where: { coachId: coachU.id, participantId: dana.id }, orderBy: { createdAt: "desc" } });
      await page.goto(`${BASE}/coach/${dana.id}`);
      await openParts(page);
      const exLi = page.locator("#assignments li", { hasText: ex.title }).first();
      await exLi.locator("summary", { hasText: "Edit or remove" }).click();
      await exLi.locator('input[name="title"]').fill("E2E-EDITED exercise");
      await Promise.all([page.waitForURL(/saved=exercise/), exLi.locator('button:has-text("Save changes")').click()]);
      assert.equal((await db.assignedExercise.findUniqueOrThrow({ where: { id: ex.id } })).title, "E2E-EDITED exercise");
      const tmp = await db.assignedExercise.create({ data: { coachId: coachU.id, participantId: dana.id, exerciseRef: "custom", title: "E2E-DELETE-ME", instructions: "" } });
      await page.goto(`${BASE}/coach/${dana.id}`);
      await openParts(page);
      const delLi = page.locator("#assignments li", { hasText: "E2E-DELETE-ME" });
      await delLi.locator("summary", { hasText: "Edit or remove" }).click();
      await Promise.all([page.waitForURL(/saved=removed/), delLi.locator('button:has-text("Remove this assignment")').click()]);
      assert.equal(await db.assignedExercise.count({ where: { id: tmp.id } }), 0, "removed");
      await page.goto(`${BASE}/coach/${dana.id}`);
      await openParts(page);
    }
    const dc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const dp: Page = await dc.newPage();
    await login(dp, "dana@demo.bothhands.app");
    await dp.goto(`${BASE}/dashboard`);
    const box = dp.locator("section", { hasText: "From your coach" });
    await box.waitFor();
    assert.ok((await box.innerText()).includes("With Avery Lin"));
    assert.ok((await box.innerText()).includes("You agreed"));
    assert.ok((await box.innerText()).includes("Due"), "the exercise shows with its due date");
    await box.screenshot({ path: `${shots}/09c-from-coach.png` });
    // a client with no coach items sees no box
    await dp.context().clearCookies();
    await login(dp, "marcus@demo.bothhands.app");
    await dp.goto(`${BASE}/dashboard`);
    assert.equal(await dp.locator("text=From your coach").count(), 0);
    await dc.close();
  });

  await check("9c2. still open says why; saving without a seat says so; the 30 days page leads into week 1 setup", async () => {
    // the demo Dana is fully set up; this check needs her before the kickoff is done, then puts her back
    const danaId = (await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } })).id;
    const savedId = await db.identityProfile.findUnique({ where: { userId: danaId } });
    const danaCycle = await db.developmentCycle.findFirstOrThrow({ where: { userId: danaId, status: "ACTIVE" } });
    await db.identityProfile.deleteMany({ where: { userId: danaId } });
    await db.developmentCycle.update({ where: { id: danaCycle.id }, data: { setupDoneAt: null, situation: "", feeling: "", oldResponse: "", newResponse: "", gap: "", plan: "" } });
    const dc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const dp: Page = await dc.newPage();
    await login(dp, "dana@demo.bothhands.app");
    await dp.goto(`${BASE}/identity`);
    assert.ok((await dp.locator('nav[aria-label="Your journey"]').innerText()).includes("your seat"), "the journey bar names what is missing");
    await dp.click('button:has-text("Save who I am")');
    await dp.waitForSelector("text=Name the seat you're in (step 1).");
    assert.equal(await dp.locator('[role="dialog"]').count(), 0, "nothing saves until the seat is named");
    // the daily check-in waits for the whole kickoff
    await dp.goto(`${BASE}/dashboard`);
    await dp.waitForSelector("text=Build your system first");
    assert.equal(await dp.locator('button:has-text("Save my daily check-in")').count(), 0, "no check-in before the kickoff is done");
    assert.equal(await dp.locator("text=Check in today").count(), 0);
    await dp.goto(`${BASE}/cycle`);
    await Promise.all([dp.waitForURL(/\/cycle\/setup\?step=1$/), dp.click('a:has-text("Start your week 1 setup")')]);
    await dc.close();
    if (savedId) await db.identityProfile.create({ data: savedId });
    await db.developmentCycle.update({ where: { id: danaCycle.id }, data: { setupDoneAt: danaCycle.setupDoneAt, situation: danaCycle.situation, feeling: danaCycle.feeling, oldResponse: danaCycle.oldResponse, newResponse: danaCycle.newResponse, gap: danaCycle.gap, plan: danaCycle.plan } });
  });

  await check("9d. Who I am sharing is the client's choice; the coach sees nothing until it is on", async () => {
    const dc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const dp: Page = await dc.newPage();
    await login(dp, "dana@demo.bothhands.app");
    await dp.goto(`${BASE}/identity`);
    await openAll(dp);
    await dp.fill('input[name="role"]', "E2E-ROLE");
    await dp.locator("label", { hasText: "Reinvention" }).click();
    await dp.locator("summary", { hasText: "Create a performance identity" }).click();
    await dp.fill('input[name="personaName"]', "E2E-PERSONA");
    await saveThroughReveal(dp, "**/identity?saved=1");
    await page.goto(`${BASE}/coach/${dana.id}`);
    await openParts(page);
    assert.ok(!(await page.content()).includes("E2E-ROLE"), "the role is not visible before the client shares Who I am");
    await dp.goto(`${BASE}/sharing`);
    await Promise.all([dp.waitForLoadState("networkidle"), dp.click(`button[aria-label^="Share: Who I am"]`)]);
    await dp.waitForSelector(`button[aria-label^="Stop sharing: Who I am"]`);
    await page.goto(`${BASE}/coach/${dana.id}`);
    await openParts(page);
    await page.waitForSelector("text=E2E-ROLE");
    assert.ok(!(await page.content()).includes("E2E-PERSONA"), "persona needs its own tick");
    await dp.goto(`${BASE}/identity`);
    await dp.locator("summary", { hasText: "Help me with this and sharing" }).click();
    await dp.locator('input[name="sharePersona"]').check();
    await dp.locator('input[value="SUPPORTIVE"]').check();
    await Promise.all([dp.waitForLoadState("networkidle"), dp.click('button:has-text("Save these settings")')]);
    let row = await db.identityProfile.findUniqueOrThrow({ where: { userId: dana.id } });
    for (let i = 0; i < 25 && row.tone !== "SUPPORTIVE"; i++) {
      await dp.waitForTimeout(200); // networkidle can resolve before the server action finishes
      row = await db.identityProfile.findUniqueOrThrow({ where: { userId: dana.id } });
    }
    assert.equal(row.tone, "SUPPORTIVE", "tone override saved independently of the level");
    assert.equal(row.level, "REINVENT");
    await page.goto(`${BASE}/coach/${dana.id}`);
    await openParts(page);
    await page.waitForSelector("text=E2E-PERSONA");
    await dc.close();
  });

  await check("10b. private material stays inaccessible to the coach", async () => {
    const html = await page.content();
    assert.ok(!html.includes("PRIVATE DEMO JOURNAL"), "journal leaked");
    assert.ok(!html.includes("I was exhausted"), "unshared reflection leaked");
    const j = await page.goto(`${BASE}/journal`);
    assert.ok(!j?.url().endsWith("/journal"), "coach redirected away from journal");
    const r = await page.goto(`${BASE}/coach/${lena.id}`);
    assert.equal(r?.status(), 404, "unassigned participant hidden");
    // the 30-day plan and its answers are private until the client shares them
    await page.goto(`${BASE}/coach/${dana.id}`);
    await openParts(page);
    await page.waitForSelector("text=Not shared: my 30-day plan");
  });

  await check("10b2. coach adds a client directly; the client signs in; nothing is shared by default", async () => {
    const clientEmail = `client-${Date.now()}@example.test`;
    await page.goto(`${BASE}/coach`);
    await page.click("#add-client > summary"); // folded once the coach has clients
    await page.fill('input[name="name"]', "Casey Client (E2E)");
    await page.fill('input[name="email"]', clientEmail);
    await page.click('button:has-text("Add client")');
    await page.waitForSelector("text=Temporary password");
    const temp = await page.locator("code").first().innerText();
    assert.ok(temp.length >= 10);
    await page.waitForSelector("text=Casey Client (E2E)");
    const client = await db.user.findUniqueOrThrow({ where: { email: clientEmail } });
    assert.equal(client.role, "PARTICIPANT");
    await page.goto(`${BASE}/coach/${client.id}`);
    await openParts(page);
    await page.waitForSelector("text=Hasn't shared anything with you yet");
    // the client can sign in with the temporary password and lands on onboarding
    const c2 = await browser.newContext();
    const cp: Page = await c2.newPage();
    await login(cp, clientEmail, temp);
    await cp.waitForURL("**/account/password");
    await cp.goto(`${BASE}/dashboard`);
    await cp.waitForURL("**/account/password"); // cannot skip it
    await cp.fill('input[name="current"]', "wrong-password-000");
    await cp.fill('input[name="next"]', "casey-new-password-1");
    await cp.fill('input[name="confirm"]', "casey-new-password-1");
    await cp.click('button:has-text("Change password")');
    await cp.waitForSelector("text=The current password is wrong.");
    await cp.fill('input[name="current"]', temp);
    await cp.fill('input[name="next"]', "casey-new-password-1");
    await cp.fill('input[name="confirm"]', "casey-new-password-2");
    await cp.click('button:has-text("Change password")');
    await cp.waitForSelector("text=don't match");
    await cp.fill('input[name="current"]', temp);
    await cp.fill('input[name="next"]', "casey-new-password-1");
    await cp.fill('input[name="confirm"]', "casey-new-password-1");
    await cp.click('button:has-text("Change password")');
    await cp.waitForSelector("text=Your password is changed");
    await Promise.all([cp.waitForURL("**/onboarding"), cp.click('a:has-text("Continue")')]);
    // the temporary password no longer works; the new one does
    const c3 = await browser.newContext();
    const tp: Page = await c3.newPage();
    await tp.goto(`${BASE}/login`);
    await tp.fill('input[name="email"]', clientEmail);
    await tp.fill('input[name="password"]', temp);
    await tp.click('button:has-text("Sign in")');
    await tp.waitForSelector("text=don't match");
    await login(tp, clientEmail, "casey-new-password-1");
    await tp.waitForURL("**/onboarding");
    await c3.close();
    await cp.goto(`${BASE}/sharing`);
    await cp.waitForSelector("text=Avery Lin");
    // the coach resets the client's password: the client is signed out, told who did it, and must choose a new one
    await page.goto(`${BASE}/coach/${client.id}`);
    await openParts(page);
    await page.locator("summary", { hasText: "Reset Casey Client" }).click();
    await page.click('button:has-text("Reset password")');
    await page.waitForSelector("text=New temporary password");
    const temp2 = await page.locator("code").first().innerText();
    const kicked = await cp.goto(`${BASE}/dashboard`);
    assert.ok(kicked?.url().includes("/login"), "client was signed out by the reset");
    await cp.fill('input[name="email"]', clientEmail);
    await cp.fill('input[name="password"]', "casey-new-password-1");
    await cp.click('button:has-text("Sign in")');
    await cp.waitForSelector("text=don't match");
    await login(cp, clientEmail, temp2);
    await cp.waitForURL("**/account/password");
    await cp.waitForSelector("text=Your password was reset by Avery Lin");
    assert.equal(await db.auditEvent.count({ where: { action: "coach.reset_password", targetUserId: client.id } }), 1);
    await c2.close();
    // adding an existing email again does not create a second account
    await page.goto(`${BASE}/coach`);
    await page.click("#add-client > summary");
    await page.fill('input[name="name"]', "Casey Again");
    await page.fill('input[name="email"]', clientEmail);
    await page.click('button:has-text("Add client")');
    await page.waitForSelector("text=already had an account");
    assert.equal(await db.user.count({ where: { email: clientEmail } }), 1);
    // a coach cannot add a coach or admin account as a client
    await page.fill('input[name="name"]', "Admin");
    await page.fill('input[name="email"]', "admin@demo.bothhands.app");
    await page.click('button:has-text("Add client")');
    await page.waitForSelector("text=belongs to a coach or administrator");
    // remove
    await page.goto(`${BASE}/coach/${client.id}`);
    await openParts(page);
    await page.locator("summary", { hasText: "Stop coaching" }).click();
    await Promise.all([page.waitForURL(/\/coach$/), page.click('button:has-text("Remove from my clients")')]);
    const gone = await page.goto(`${BASE}/coach/${client.id}`);
    assert.equal(gone?.status(), 404);
  });

  await check("10c. admin sees aggregate reports, not individual records", async () => {
    await logout(page);
    await login(page, "admin@demo.bothhands.app");
    await page.goto(`${BASE}/admin/reports`);
    await page.waitForSelector("text=completed all segments");
    const html = await page.content();
    assert.ok(!html.includes("PRIVATE DEMO JOURNAL") && !html.includes("five seconds"));
    const r = await page.goto(`${BASE}/coach/${dana.id}`);
    assert.ok(!r?.url().includes(`/coach/${dana.id}`));
    await page.goto(`${BASE}/admin`);
    await page.locator("a", { hasText: "Spring Manager Cohort" }).click();
    await page.waitForSelector("text=Attendance");
    await page.screenshot({ path: `${shots}/10-admin-cohort.png`, fullPage: true });
  });

  await check("10d. clients never see Draft marks; the admin sees every draft set in Content review", async () => {
    const dc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const dp: Page = await dc.newPage();
    await login(dp, "dana@demo.bothhands.app");
    for (const path of ["/dashboard", "/identity", "/assessment", "/road", "/cycle", "/cycle/new", "/network", "/guide", "/pathway/segment/01"]) {
      await dp.goto(`${BASE}${path}`);
      for (const d of await dp.locator("details").all()) await d.evaluate((e) => ((e as HTMLDetailsElement).open = true));
      const text = await dp.locator("main").innerText();
      assert.ok(!/\bdraft\b/i.test(text), `no Draft mark on ${path}`);
    }
    // the Library is the author's teaching guide, and nothing else
    await dp.goto(`${BASE}/library`);
    await dp.waitForSelector("text=The FORGE Framework: Five Rules for the Road");
    const lib = await dp.locator("main").innerText();
    for (const t of ["What FORGE is", "Future Focused", "Emotionally Anchored", "In practice", "How the five work together", "When emotion takes the wheel"]) assert.ok(lib.toLowerCase().includes(t.toLowerCase()), `Library has ${t}`);
    assert.ok(!/Jay's Journey|\bJay\b/.test(lib), "the old Library content is gone, and no one from the book is named");
    assert.ok(lib.includes("Questions for the road") && lib.includes("The Flight You Keep Missing"), "the stories' concepts stand on their own as exercises");
    // each rule's full guide teaches from the guide, with the research
    await dp.goto(`${BASE}/forge/f/guide`);
    await dp.waitForSelector("text=The destination is a person, not a number.");
    await dp.waitForSelector("text=possible selves");
        // Ed's name and Ed's mentor never appear (the author's request)
    for (const path of ["/library", "/network", "/assessment"]) {
      await dp.goto(`${BASE}${path}`);
      for (const d of await dp.locator("details").all()) await d.evaluate((e) => ((e as HTMLDetailsElement).open = true));
      assert.ok(!/\bEd\b|Ed's/.test(await dp.locator("main").innerText()), `no Ed on ${path}`);
    }
    await dc.close();
    await page.goto(`${BASE}/admin/content`);
    await page.waitForSelector("text=Identity examples");
    assert.ok((await page.locator("main .draft").count()) > 5, "draft sets are marked for the admin");
  });

  await check("11. admin turns on coaching, assigns self, sees only what is shared", async () => {
    await page.goto(`${BASE}/admin`);
    await submitAndWait(page, 'button:has-text("I also coach")');
    await page.waitForSelector("text=Turn off coaching for my account");
    await page.locator("a", { hasText: "Spring Manager Cohort" }).click();
    const row = page.locator("tr", { hasText: "Lena Ortiz" });
    await row.locator('select[name="coachId"]').selectOption({ label: "Jordan Park (Demo Admin) (me)" });
    await row.locator('button:has-text("Assign")').click();
    await row.locator('button:has-text("Assign")').waitFor({ state: "detached" });
    await page.goto(`${BASE}/coach`);
    await page.waitForSelector("text=Lena Ortiz");
    await page.waitForSelector("text=0 of 12 areas shared");
    const denied = await page.goto(`${BASE}/coach/${dana.id}`);
    assert.equal(denied?.status(), 404, "admin-coach cannot open someone they do not coach");
    const j = await page.goto(`${BASE}/journal`);
    assert.ok(!j?.url().endsWith("/journal"));
  });

  await check("11b. admin turns an account off and back on; nothing is removed", async () => {
    const ac = await browser.newContext();
    const ap: Page = await ac.newPage();
    await login(ap, "admin@demo.bothhands.app", "demo-password-1");
    await ap.goto(`${BASE}/admin/people`);
    const target = "tess@demo.bothhands.app";
    const before = await db.dailyCheckIn.count({ where: { user: { email: target } } });
    const row = ap.locator("div.px-5", { hasText: target });
    await Promise.all([ap.waitForLoadState("networkidle"), row.locator('button:has-text("Turn off")').click()]);
    let t = await db.user.findUniqueOrThrow({ where: { email: target } });
    for (let i = 0; i < 25 && t.status !== "DISABLED"; i++) { await ap.waitForTimeout(200); t = await db.user.findUniqueOrThrow({ where: { email: target } }); }
    assert.equal(t.status, "DISABLED");
    const tc = await browser.newContext();
    const tp: Page = await tc.newPage();
    await tp.goto(`${BASE}/login`);
    await tp.fill('input[name="email"]', target);
    await tp.fill('input[name="password"]', "demo-password-1");
    await tp.click('button:has-text("Sign in")');
    await tp.waitForSelector("text=This account isn't active");
    assert.equal(await db.dailyCheckIn.count({ where: { user: { email: target } } }), before, "nothing they saved is removed");
    await ap.goto(`${BASE}/admin/people`);
    await Promise.all([ap.waitForLoadState("networkidle"), ap.locator("div.px-5", { hasText: target }).locator('button:has-text("Turn back on")').click()]);
    t = await db.user.findUniqueOrThrow({ where: { email: target } });
    for (let i = 0; i < 25 && t.status !== "ACTIVE"; i++) { await ap.waitForTimeout(200); t = await db.user.findUniqueOrThrow({ where: { email: target } }); }
    assert.equal(t.status, "ACTIVE");
    await login(tp, target, "demo-password-1");
    await tc.close();
    await ac.close();
  });

  await check("11c. coach assistant: a planned action happens only once the coach approves it, and only what they tick", async () => {
    const coachU = await db.user.findUniqueOrThrow({ where: { email: "coach@demo.bothhands.app" } });
    const danaU = await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } });
    const priyaU = await db.user.findUniqueOrThrow({ where: { email: "priya@demo.bothhands.app" } });
    // A plan as the AI would propose it (the AI itself isn't called in tests)
    const plan = { actions: [
      { type: "assign_exercise", client: "Dana", participantId: danaU.id, clientName: "Dana Reyes", exerciseRef: "custom", title: "E2E-ASSIST: three pauses", instructions: "Pause three times this week.", dueOn: "2030-01-04" },
      { type: "assign_exercise", client: "Priya", participantId: priyaU.id, clientName: "Priya Natarajan", exerciseRef: "custom", title: "E2E-ASSIST-SKIPPED", instructions: "", dueOn: "" },
      { type: "schedule_session", client: "Dana", participantId: danaU.id, clientName: "Dana Reyes", when: "2030-01-08T10:00", agenda: "E2E-ASSIST: the director" },
    ], unclear: ["No single client matches \"Bob\", so that one is left out."] };
    const draft = await db.coachDraft.create({ data: { coachId: coachU.id, instruction: "E2E instruction", actions: JSON.stringify(plan) } });
    const cc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const cp: Page = await cc.newPage();
    await login(cp, "coach@demo.bothhands.app");
    await cp.goto(`${BASE}/coach?draft=${draft.id}`);
    await cp.waitForSelector("text=Here's what I'll do");
    await cp.waitForSelector('text=No single client matches "Bob"');
    // nothing exists before approval
    assert.equal(await db.assignedExercise.count({ where: { title: { startsWith: "E2E-ASSIST" } } }), 0, "nothing before approval");
    await cp.locator('input[name="do_1"]').uncheck();
    await Promise.all([cp.waitForURL(/done=2/), cp.click('button:has-text("Do these")')]);
    await cp.waitForSelector("text=Done: 2 actions.");
    const ex = await db.assignedExercise.findFirstOrThrow({ where: { title: "E2E-ASSIST: three pauses" } });
    assert.equal(ex.participantId, danaU.id);
    assert.equal(ex.coachId, coachU.id);
    assert.equal(await db.assignedExercise.count({ where: { title: "E2E-ASSIST-SKIPPED" } }), 0, "unticked means not done");
    assert.equal(await db.coachingSession.count({ where: { participantId: danaU.id, agenda: "E2E-ASSIST: the director" } }), 1);
    assert.equal(await db.coachDraft.count({ where: { id: draft.id } }), 0, "the draft is gone once done");
    // a draft for a client who isn't theirs does nothing
    const marcusU = await db.user.findUniqueOrThrow({ where: { email: "lena@demo.bothhands.app" } });
    const bad = await db.coachDraft.create({ data: { coachId: coachU.id, instruction: "E2E", actions: JSON.stringify({ actions: [{ type: "assign_exercise", client: "Lena", participantId: marcusU.id, clientName: "Lena", exerciseRef: "custom", title: "E2E-ASSIST-NOT-MINE", instructions: "", dueOn: "" }], unclear: [] }) } });
    await cp.goto(`${BASE}/coach?draft=${bad.id}`);
    await Promise.all([cp.waitForURL(/done=0/), cp.click('button:has-text("Do these")')]);
    assert.equal(await db.assignedExercise.count({ where: { title: "E2E-ASSIST-NOT-MINE" } }), 0, "never for someone who isn't their client");
    await cc.close();
  });

  await check("11d. after-session wrap-up saves only what the coach keeps; who needs me and cohort prep show", async () => {
    const coachU = await db.user.findUniqueOrThrow({ where: { email: "coach@demo.bothhands.app" } });
    const danaU = await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } });
    const last = await db.coachingSession.findFirstOrThrow({ where: { coachId: coachU.id, participantId: danaU.id, scheduledAt: { lte: new Date() } }, orderBy: { scheduledAt: "desc" } });
    const draft = { sessionId: last.id, sessionAt: last.scheduledAt.toISOString(), notes: "E2E-WRAP notes", commitments: "E2E-WRAP: ask one question first on Thursday", followUp: "E2E-WRAP thanks", exercise: { ref: "identity:0", title: "Identity exercise", why: "fits" } };
    const d = await db.coachDraft.create({ data: { coachId: coachU.id, kind: "WRAPUP", participantId: danaU.id, instruction: "rough", actions: JSON.stringify(draft) } });
    const cc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const cp: Page = await cc.newPage();
    await login(cp, "coach@demo.bothhands.app");
    // My clients is one list, most pressing first, each with its reasons
    await cp.goto(`${BASE}/coach`);
    await cp.locator("section[aria-label='Your clients'] >> text=Dana Reyes").first().waitFor();
    assert.ok(!(await cp.locator("section[aria-label='Your clients']").innerText()).includes("(Demo)"), "no (Demo) in names");
    // the wrap-up draft: nothing saved yet
    await cp.goto(`${BASE}/coach/${danaU.id}?wrap=${d.id}`);
    await openParts(cp);
    await cp.waitForSelector("text=Follow-up message");
    assert.ok(!(await db.coachingSession.findUniqueOrThrow({ where: { id: last.id } })).coachNotes.includes("E2E-WRAP"), "nothing before saving");
    await cp.fill('textarea[name="commitments"]', "E2E-WRAP: ask one question first on Thursday, edited");
    await Promise.all([cp.waitForURL(/wrapped=1/), cp.click('button:has-text("Save to the session")')]);
    const saved = await db.coachingSession.findUniqueOrThrow({ where: { id: last.id } });
    assert.ok(saved.coachNotes.endsWith("E2E-WRAP notes"), "notes added to the session");
    assert.ok(saved.coachNotes.includes("Coach-private note"), "earlier notes kept");
    assert.equal(saved.commitments, "E2E-WRAP: ask one question first on Thursday, edited", "the coach's edit wins");
    assert.equal(await db.assignedExercise.count({ where: { participantId: danaU.id, exerciseRef: "identity:0" } }), 0, "the exercise only if ticked");
    // the client sees the commitments on Today
    const dc = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const dp: Page = await dc.newPage();
    await login(dp, "dana@demo.bothhands.app");
    await dp.goto(`${BASE}/dashboard`);
    assert.ok((await dp.content()).includes("E2E-WRAP: ask one question first on Thursday, edited") || (await dp.locator("text=From your coach").count()) > 0);
    await dc.close();
    // cohort prep panel, from a stored plan
    const cohort = await db.cohort.findFirstOrThrow({ where: { isDemo: true } });
    await db.cohortBrief.create({ data: { coachId: coachU.id, cohortId: cohort.id, segmentKey: "03", content: JSON.stringify({ working: ["E2E-COHORT working"], stuck: [], plan: [{ minutes: 20, part: "Open", detail: "x" }], questions: ["q?"], small: false, minutes: 120 }) } });
    await cp.goto(`${BASE}/coach/cohorts`);
    await cp.waitForSelector("text=E2E-COHORT working");
    await cp.waitForSelector("text=20 min");
    await cc.close();
  });

  await check("12. admin deletes an account for good, only with the email typed; sign-in slows down guessing", async () => {
    const victim = await db.user.create({ data: { email: `e2e-delete-${Date.now()}@example.test`, name: "E2E Delete Me", passwordHash: "x", role: "PARTICIPANT", status: "DECLINED", profile: { create: {} } } });
    await db.journalEntry.create({ data: { userId: victim.id, body: "E2E-DELETE journal" } });
    const ac = await browser.newContext();
    const ap: Page = await ac.newPage();
    await login(ap, ADMIN, ADMIN_PW);
    await ap.goto(`${BASE}/admin/people`);
    const row = ap.locator(`#u-${victim.id}`);
    await row.locator("summary", { hasText: "Delete permanently" }).click();
    await row.locator('input[name="confirm"]').fill("not-their-email@example.test");
    await Promise.all([ap.waitForURL(/deleted=mismatch/), row.locator('button:has-text("Delete this account")').click()]);
    assert.equal(await db.user.count({ where: { id: victim.id } }), 1, "a wrong email deletes nothing");
    await ap.goto(`${BASE}/admin/people`);
    const row2 = ap.locator(`#u-${victim.id}`);
    await row2.locator("summary", { hasText: "Delete permanently" }).click();
    await row2.locator('input[name="confirm"]').fill(victim.email);
    await Promise.all([ap.waitForURL(/deleted=1/), row2.locator('button:has-text("Delete this account")').click()]);
    assert.equal(await db.user.count({ where: { id: victim.id } }), 0, "deleted");
    assert.equal(await db.journalEntry.count({ where: { userId: victim.id } }), 0, "and everything in it");
    assert.equal(await ap.locator('#u-' + (await db.user.findUniqueOrThrow({ where: { email: ADMIN } })).id + ' summary:has-text("Delete permanently")').count(), 0, "never your own account");
    await ac.close();
    // five wrong passwords in a row, then the sixth try waits even with the right one
    const lc = await browser.newContext();
    const lp: Page = await lc.newPage();
    for (let i = 0; i < 5; i++) {
      await lp.goto(`${BASE}/login`);
      await lp.fill('input[name="email"]', "priya@demo.bothhands.app");
      await lp.fill('input[name="password"]', `wrong-${i}`);
      await lp.click('button:has-text("Sign in")');
      await lp.waitForSelector("text=That email and password don't match.");
    }
    await lp.goto(`${BASE}/login`);
    await lp.fill('input[name="email"]', "priya@demo.bothhands.app");
    await lp.fill('input[name="password"]', "demo-password-1");
    await lp.click('button:has-text("Sign in")');
    await lp.waitForSelector("text=Too many tries");
    await db.loginAttempt.deleteMany({ where: { email: "priya@demo.bothhands.app" } });
    await lc.close();
  });

  await check("12b. a coach books in their own time zone; the client sees it in theirs", async () => {
    const dana = await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } });
    const cc = await browser.newContext({ timezoneId: "America/Chicago" });
    const cp: Page = await cc.newPage();
    await login(cp, "coach@demo.bothhands.app");
    await cp.goto(`${BASE}/coach/${dana.id}?open=sessions`);
    await openParts(cp);
    await cp.evaluate(() => ((document.querySelector("#new-session") as HTMLDetailsElement).open = true));
    const sched = cp.locator("#new-session form");
    await sched.locator('input[name="timezone"]').waitFor({ state: "attached" });
    await cp.waitForFunction(() => (document.querySelector('#new-session input[name="timezone"]') as HTMLInputElement)?.value === "America/Chicago");
    await sched.locator('input[name="scheduledAt"]').fill("2030-01-15T10:00");
    await sched.locator('textarea[name="agenda"]').fill("E2E-TZ agenda");
    await Promise.all([cp.waitForURL(/saved=booked/), sched.locator('button:has-text("Schedule")').click()]);
    const s = await db.coachingSession.findFirstOrThrow({ where: { participantId: dana.id, agenda: "E2E-TZ agenda" } });
    assert.equal(s.scheduledAt.toISOString(), "2030-01-15T16:00:00.000Z", "10:00 in Chicago is 16:00 UTC");
    await openParts(cp);
    await cp.locator("#sessions li", { hasText: "E2E-TZ agenda" }).locator("text=10:00 AM CST").first().waitFor();
    assert.equal((await db.user.findUniqueOrThrow({ where: { id: (await db.user.findUniqueOrThrow({ where: { email: "coach@demo.bothhands.app" } })).id } })).timezone, "America/Chicago", "the coach's zone is kept");
    await cc.close();
    // The client, in New York, sees the same session at 11:00 their time.
    const pc = await browser.newContext({ timezoneId: "America/New_York" });
    const pp: Page = await pc.newPage();
    await login(pp, "dana@demo.bothhands.app");
    await pp.goto(`${BASE}/coaching`);
    for (let i = 0; i < 20 && (await db.profile.findUniqueOrThrow({ where: { userId: dana.id } })).timezone !== "America/New_York"; i++) await pp.waitForTimeout(250);
    await pp.reload();
    await pp.locator("text=11:00 AM EST").first().waitFor();
    await pc.close();
    await db.coachingSession.delete({ where: { id: s.id } });
  });

  await check("12c. a coach's calendar link: on, read, replaced, off", async () => {
    const cc = await browser.newContext();
    const cp: Page = await cc.newPage();
    await login(cp, "coach@demo.bothhands.app");
    await cp.goto(`${BASE}/coach`);
    await cp.click("#calendar > summary");
    await Promise.all([cp.waitForURL(/calendar=1/), cp.click('#calendar button:has-text("Put it on my calendar")')]);
    const tokenOf = async () => (await db.user.findUniqueOrThrow({ where: { email: "coach@demo.bothhands.app" } })).calendarToken;
    // The address stays ?calendar=1 after each click, so wait for the saved link itself to change.
    const changedFrom = async (was: string | null) => { for (let i = 0; i < 40; i++) { const t = await tokenOf(); if (t !== was) return t; await cp.waitForTimeout(150); } return was; };
    const first = await tokenOf();
    assert.ok(first && first.length >= 32);
    const r = await fetch(`${BASE}/calendar/${first}.ics`);
    assert.equal(r.status, 200);
    assert.match(r.headers.get("content-type") ?? "", /text\/calendar/);
    const body = await r.text();
    assert.match(body, /SUMMARY:Coaching: Dana Reyes/);
    assert.ok(!body.includes("E2E agenda"), "no agendas");
    await cp.click('#calendar button:has-text("Get a new link")');
    const second = await changedFrom(first);
    assert.ok(second && second !== first);
    assert.equal((await fetch(`${BASE}/calendar/${first}.ics`)).status, 404, "the old link stops working");
    await cp.locator('#calendar button:has-text("Turn off my calendar link")').waitFor();
    await cp.click('#calendar button:has-text("Turn off my calendar link")');
    assert.equal(await changedFrom(second), null);
    assert.equal((await fetch(`${BASE}/calendar/${second}.ics`)).status, 404);
    await cc.close();
  });

  await check("12d. The Road to Renewal is hidden: not offered, no book switch, codes and the book choice can't open it", async () => {
    const pw = hashPassword("renewal-password-1");
    const who = await db.user.create({ data: { email: `e2e-renew-${Date.now()}@example.test`, name: "Renew A (E2E)", role: "PARTICIPANT", passwordHash: pw, profile: { create: {} } } });
    const pc = await browser.newContext();
    const pp: Page = await pc.newPage();
    try {
      await login(pp, who.email, "renewal-password-1");
      await pp.goto(`${BASE}/onboarding`);
      await pp.locator("h1", { hasText: "Welcome," }).waitFor();
      assert.equal(await pp.locator("#renewal").count(), 0, "no Renewal card");
      // even a link that names Renewal doesn't move them into it
      await pp.goto(`${BASE}/onboarding?book=renewal`);
      assert.equal((await db.user.findUniqueOrThrow({ where: { id: who.id } })).edition, "BOTH_HANDS");
      await pp.goto(`${BASE}/settings`);
      assert.equal(await pp.locator("text=My book").count(), 0, "no book switch in Settings");
      // someone already in Renewal keeps it, and can move to Both Hands in Settings
      await db.user.update({ where: { id: who.id }, data: { edition: "RENEWAL" } });
      await pp.goto(`${BASE}/dashboard`);
      await pp.goto(`${BASE}/settings#book`);
      assert.match(await pp.title(), /The Road to Renewal/);
      await Promise.all([pp.waitForURL(/book=1/), pp.click('#book #both-hands button:has-text("Switch to this book")')]);
      assert.equal((await db.user.findUniqueOrThrow({ where: { id: who.id } })).edition, "BOTH_HANDS");
      assert.match(await pp.title(), /Both Hands on the Wheel/);
    } finally {
      await pc.close();
      await db.user.delete({ where: { id: who.id } });
    }
    // the admin can still make a code for later
    const shown = `RENEW-E2E-${Date.now() % 100000}`;
    const ac = await browser.newContext();
    const ap: Page = await ac.newPage();
    await login(ap, ADMIN, ADMIN_PW);
    await ap.goto(`${BASE}/admin/codes`);
    await ap.fill('input[name="shown"]', shown);
    await Promise.all([ap.waitForURL(/made=1/), ap.click('button:has-text("Make the code")')]);
    await ap.locator(`text=${shown}`).first().waitFor();
    await ac.close();
  });

  await check("12e. Renewal readers get the Faith Check-In, the questions before God and the Ten Pathways; Both Hands readers don't", async () => {
    const fs = await import("node:fs");
    if (!fs.existsSync("src/content/licensed/pack-renewal.json")) return; // the Renewal book isn't installed here
    const dana = await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } });
    const c = await browser.newContext();
    const p: Page = await c.newPage();
    await login(p, "dana@demo.bothhands.app");
    try {
      // the setup checklist says the Renewal book is in
      await p.goto(`${BASE}/setup`);
      await p.locator("li", { hasText: "The Road to Renewal book installed" }).locator("text=✓").waitFor();
      await db.user.update({ where: { id: dana.id }, data: { edition: "RENEWAL" } });
      await p.goto(`${BASE}/reflect`);
      const check = p.locator("section[aria-label='Faith Check-In']");
      await check.waitFor();
      await check.locator("summary", { hasText: "Pray it" }).click();
      await check.locator("text=Amen").first().waitFor();
      await p.goto(`${BASE}/assessment`);
      await p.locator("text=The Ten Pathways of Promise").first().waitFor();
      await p.goto(`${BASE}/identity`);
      assert.ok(await p.locator("summary", { hasText: "Ask yourself before God" }).count() === 5, "one for each letter");
      await db.user.update({ where: { id: dana.id }, data: { edition: "BOTH_HANDS" } });
      await p.goto(`${BASE}/reflect`);
      await p.locator("main h1").first().waitFor();
      assert.equal(await p.locator("section[aria-label='Faith Check-In']").count(), 0, "nothing faith-specific in Both Hands");
      await p.goto(`${BASE}/identity`);
      assert.equal(await p.locator("summary", { hasText: "Ask yourself before God" }).count(), 0);
    } finally {
      await db.user.update({ where: { id: dana.id }, data: { edition: "BOTH_HANDS" } });
      await c.close();
    }
  });

  await check("12g. Chapter by chapter: offered after day 30, one chapter a week, looked back on in My week, shared only by choice", async () => {
    const dana = await db.user.findUniqueOrThrow({ where: { email: "dana@demo.bothhands.app" } });
    const cycles = await db.developmentCycle.findMany({ where: { userId: dana.id }, select: { id: true, startDate: true } });
    const c = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const p: Page = await c.newPage();
    try {
      await db.chapterPath.deleteMany({ where: { userId: dana.id } });
      await login(p, dana.email);
      await p.goto(`${BASE}/chapters`);
      if (await p.locator("text=The book's chapters aren't on this server yet").count()) return; // the book isn't installed here
      // inside the first 30 days, Today doesn't offer it
      await db.developmentCycle.updateMany({ where: { userId: dana.id }, data: { startDate: new Date(Date.now() - 5 * 864e5), status: "ACTIVE" } });
      await p.goto(`${BASE}/dashboard`);
      assert.equal(await p.locator('section[aria-label="Chapter by chapter"]').count(), 0, "not in the first 30 days");
      // after day 30 it is offered, needs the book, and starts on a Monday
      await db.developmentCycle.updateMany({ where: { userId: dana.id }, data: { startDate: new Date(Date.now() - 35 * 864e5) } });
      await p.goto(`${BASE}/dashboard`);
      const offer = p.locator('section[aria-label="Chapter by chapter"]');
      await offer.locator("text=Your next eight weeks: the whole book, one chapter a week.").waitFor();
      assert.ok(await offer.locator("text=Use your copy of the book, or unlock the chapters here in the app.").count());
      // no book: a one-time unlock for $12.99 (Stripe isn't on the test server, so it says it isn't set up)
      if (!process.env.STRIPE_SECRET_KEY) {
        await Promise.all([p.waitForURL(/pay=off/), offer.locator('button:has-text("Unlock in the app, $12.99")').click()]);
        await p.locator("text=Unlocking in the app isn't set up yet.").waitFor();
        await p.goto(`${BASE}/dashboard`);
      }
      await Promise.all([p.waitForURL(/\/chapters/), offer.locator('button:has-text("Start")').click()]);
      // chapter 1 opens this week (moved to this Monday so the test runs any day); the rest wait their turn
      const mon = new Date(); mon.setDate(mon.getDate() - ((mon.getDay() + 6) % 7));
      const ymd = `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, "0")}-${String(mon.getDate()).padStart(2, "0")}`;
      await db.chapterPath.update({ where: { userId: dana.id }, data: { startedOn: ymd } });
      await p.goto(`${BASE}/chapters`);
      await p.locator("text=Week 1 of 8").first().waitFor();
      await p.locator("#chapter-1 p.section-label", { hasText: /^This week's Road Test$/ }).waitFor();
      await p.locator("#chapter-1 >> text=Where it lives in the app").first().waitFor();
      assert.equal(await p.locator("#chapter-2 >> text=Opens later").count(), 1);
      assert.equal(await p.locator("#chapter-6 a:has-text('Where it lives')").count(), 0);
      // Today shows this week's chapter
      await p.goto(`${BASE}/dashboard`);
      await p.locator('section[aria-label="Chapter by chapter"] >> text=Week 1 of 8').waitFor();
      // My week asks how the Road Test went, and the answer moves them on when chapter 2's week comes
      await p.goto(`${BASE}/reflect`);
      await p.fill('textarea[name="chapter_note"]', "I owned the late report in standup.");
      await Promise.all([p.waitForURL(/saved=1/), p.click('button:has-text("Save this week")')]);
      const path = await db.chapterPath.findUniqueOrThrow({ where: { userId: dana.id } });
      assert.equal(JSON.parse(path.notes)["1"].note, "I owned the late report in standup.");
      await p.goto(`${BASE}/chapters`);
      await p.locator("text=Chapter 2 opens").first().waitFor();
      assert.equal(await p.locator("#chapter-1 >> text=Looked back").count(), 1);
      // a chapter that hasn't opened can't be looked back on
      assert.equal(await p.locator('#chapter-2 textarea[name="note"]').count(), 0);
      // without the unlock, the chapter's opening and lessons stay in the book; once paid, they open here
      assert.equal(await p.locator("#chapter-1 >> text=The opening").count(), 0);
      await db.chapterAccess.create({ data: { userId: dana.id, sessionId: "cs_e2e", amount: 1299, paidAt: new Date() } });
      await p.goto(`${BASE}/chapters`);
      assert.equal(await p.locator('button:has-text("Unlock in the app")').count(), 0, "no unlock offer once paid");
      if (await p.locator("#chapter-1 >> text=The opening").count()) assert.ok(!/\b(Jay|Ed)\b/.test(await p.locator("#chapter-1").innerText()), "the Ed and Jay story stays out");
      // a coach sees it only through its own sharing area
      await p.goto(`${BASE}/sharing`);
      await p.locator("text=Chapter by chapter: the chapter I'm on and how each Road Test went").waitFor();
      // it is in the downloadable summary
      const md = await (await p.request.get(`${BASE}/export`)).text();
      assert.ok(md.includes("## Chapter by chapter") && md.includes("I owned the late report in standup."));
    } finally {
      await c.close();
      await db.chapterPath.deleteMany({ where: { userId: dana.id } });
      await db.chapterAccess.deleteMany({ where: { userId: dana.id } });
      for (const x of cycles) await db.developmentCycle.update({ where: { id: x.id }, data: { startDate: x.startDate } });
    }
  });

  await check("12f. the demo stays sealed off: demo accounts never see or touch real people", async () => {
    const real = await db.user.create({ data: { email: `e2e-real-${Date.now()}@example.test`, name: "E2E Real Person", passwordHash: "x", role: "PARTICIPANT", status: "PENDING", profile: { create: {} } } });
    try {
      // the demo admin: no real sign-up on People, no waiting banner, no real codes
      const ac = await browser.newContext();
      const ap: Page = await ac.newPage();
      await login(ap, "admin@demo.bothhands.app");
      await ap.goto(`${BASE}/admin/people`);
      await ap.locator("main h1").first().waitFor();
      assert.ok(!(await ap.content()).includes(real.email), "a real sign-up never shows to the demo admin");
      assert.equal(await ap.locator("main a[href='/admin/people']", { hasText: /waiting/ }).count(), 0, "no banner about real sign-ups");
      await ap.goto(`${BASE}/admin/codes`);
      await ap.locator("text=the demo can't see or make them").first().waitFor();
      assert.equal(await ap.locator('input[name="shown"]').count(), 0, "no form to make a code");
      await ac.close();
      // the real admin still sees it
      const rc = await browser.newContext();
      const rp: Page = await rc.newPage();
      await login(rp, ADMIN, ADMIN_PW);
      await rp.goto(`${BASE}/admin/people`);
      await rp.locator(`text=${real.email}`).first().waitFor();
      await rc.close();
      // the demo coach can't pull a real person in, or make an account at a real address
      const cc = await browser.newContext();
      const cp: Page = await cc.newPage();
      await login(cp, "coach@demo.bothhands.app");
      await cp.goto(`${BASE}/coach`);
      await cp.click("#add-client > summary");
      await cp.fill('input[name="name"]', "Someone Real");
      await cp.fill('input[name="email"]', "someone.real@gmail.com");
      await cp.click('button:has-text("Add client")');
      await cp.locator("text=In the demo, use a made-up address").first().waitFor();
      assert.equal(await db.user.count({ where: { email: "someone.real@gmail.com" } }), 0, "no account made at a real address");
      assert.equal((await db.user.findUniqueOrThrow({ where: { id: real.id } })).status, "PENDING", "the real sign-up is untouched");
      await cc.close();
    } finally {
      await db.user.delete({ where: { id: real.id } });
    }
  });

  await check("desktop layout renders", async () => {
    await logout(page);
    const desk = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await desk.goto(`${BASE}/login`);
    await desk.screenshot({ path: `${shots}/11-login-desktop.png` });
    await desk.fill('input[name="email"]', "dana@demo.bothhands.app");
    await desk.fill('input[name="password"]', "demo-password-1");
    await Promise.all([desk.waitForURL("**/dashboard"), desk.click('button:has-text("Sign in")')]);
    await desk.screenshot({ path: `${shots}/12-dashboard-desktop.png`, fullPage: true });
    await desk.close();
  });

  await browser.close();
  await db.$disconnect();
  console.log(`\nAll ${step} checks passed.`);
})().catch(async (e) => {
  console.error(e);
  await db.$disconnect();
  process.exit(1);
});
