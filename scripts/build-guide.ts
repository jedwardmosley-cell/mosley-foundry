/**
 * Builds the complete guide, public/both-hands-guide.pdf, from docs/guide/guide.html.
 * Run it after changing the guide's words or its screenshots: npx tsx scripts/build-guide.ts
 */
import path from "node:path";
import { chromium } from "playwright";

(async () => {
  const src = path.resolve("docs/guide/guide.html");
  const out = path.resolve("public/both-hands-guide.pdf");
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto(`file://${src}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.pdf({ path: out, format: "Letter", printBackground: true, preferCSSPageSize: true });
  await browser.close();
  console.log(`Wrote ${out}`);
})();
