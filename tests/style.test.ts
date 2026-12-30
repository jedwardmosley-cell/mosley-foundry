import { test } from "node:test";
import assert from "node:assert/strict";
import { plainPunctuation, HOUSE_STYLE } from "../src/lib/ai";
import * as options from "../src/content/options";
import * as guide from "../src/content/guide";
import * as identity from "../src/content/identity";
import * as tone from "../src/lib/identityTone";
import { FORGE_LINES } from "../src/content/forgeLines";
import * as headline from "../src/lib/todayHeadline";
import * as examples from "../src/content/identityExamples";
import { FORGE_OPENING } from "../src/content/whoIAm";
import * as legal from "../src/content/legal";
import { MEMBERSHIP_WORDS, PLANS, TRIAL_EMAILS } from "../src/content/membership";

const BANNED = /\b(steady|steadi\w*|drift\w*|rhythm\w*|navigat\w*|resonat\w*|lean into|under pressure|accumulat\w*|compound\w*|holds?|held|actually|honestly|genuinely|nobody|everybody)\b/i;

test("AI output gets straight quotes and no em dashes", () => {
  assert.equal(plainPunctuation("You said \u201Cpause\u201D \u2014 that\u2019s good."), "You said \"pause\", that's good.");
});

test("house style is part of the AI instructions", () => {
  assert.match(HOUSE_STYLE, /No em dashes/);
  assert.match(HOUSE_STYLE, /steady, drift, rhythm/);
});

test("quick-pick options and the guide follow the house style", () => {
  const all: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string") all.push(v);
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  walk(options);
  walk(guide);
  walk(identity);
  walk(tone);
  walk(FORGE_LINES);
  walk(FORGE_OPENING);
  walk(legal);
  walk(PLANS);
  walk(MEMBERSHIP_WORDS);
  for (const f of [MEMBERSHIP_WORDS.trial, MEMBERSHIP_WORDS.trialSoon, MEMBERSHIP_WORDS.bannerSoon]) walk(f("January 30"));
  walk(MEMBERSHIP_WORDS.member("monthly", "May 1"));
  walk(MEMBERSHIP_WORDS.memberEnding("May 1"));
  walk(TRIAL_EMAILS.ending("Dana", "Saturday", "https://x").text);
  walk(TRIAL_EMAILS.ended("Dana", "https://x").text);
  walk(headline.MOOD_LABEL);
  for (const o of [{ cycle: false, finished: false, day: 0 }, { cycle: true, finished: true, day: 30 }, { cycle: true, finished: false, day: 12 }]) walk(headline.todayHeadline(o));
  // The author's identity examples get the same banned-word and "X, not Y" checks.
  const ex: string[] = [];
  JSON.stringify(examples, (_k, v) => { if (typeof v === "string") ex.push(v); return v; });
  for (const t of ex) {
    assert.ok(!BANNED.test(t), `banned word in: ${t}`);
    assert.ok(!/, not /.test(t), `"X, not Y" pattern in: ${t}`);
  }
  const texts = all.filter((s) => s.includes(" "));
  assert.ok(texts.length > 50);
  for (const t of texts) {
    assert.ok(!BANNED.test(t), `banned word in: ${t}`);
    assert.ok(!/[\u2014\u201C\u201D\u2018\u2019]/.test(t), `em dash or curly quote in: ${t}`);
    assert.ok(!/, not /.test(t), `"X, not Y" pattern in: ${t}`);
  }
});

import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

test("only Both Hands on the Wheel, FORGE and Discipline by Design are capitalized names", () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(p) && !p.endsWith("public-pack.ts")) files.push(p); } };
  walk("src");
  const NAMES = /[a-z,] +(Blueprint|Design Inventory|Identity Shift|Road Library|Private Journal|Weekly Reflection|Core Alignment|Role Transition|Identity Reinvention)\b|AI Companion|FORGE (Statement|Plan|Identity|Assessment)\b/;
  for (const f of files) {
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      if (/Source>|Ch\. |[^h]ref:/.test(line)) return; // book citations keep the book's own titles
      assert.ok(!NAMES.test(line), `${f}:${i + 1} capitalizes a secondary name: ${line.trim().slice(0, 120)}`);
    });
  }
});

test("the app is standalone: clients never see the workbook or worksheet named", () => {
  const files: string[] = [];
  const walk = (d: string) => { for (const f of readdirSync(d)) { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(ts|tsx)$/.test(p)) files.push(p); } };
  walk("src");
  // Admin-only setup screens may name the source files. Code names, comments and internal source fields are fine.
  const adminOnly = /SetupForms\.tsx$|app\/setup\/|content\/(index|types)\.ts$/;
  const internal = /WORKBOOK_30|basis\??: |^\s*(\*|\/\/|\/\*)|\/\/ source is internal only|To replace the book and workbook content|Never mention a workbook/;
  for (const f of files) {
    if (adminOnly.test(f)) continue;
    readFileSync(f, "utf8").split("\n").forEach((line, i) => {
      if (internal.test(line)) return;
      assert.ok(!/workbook|worksheet|Section (One|Two|Three|Four|Five|Six|Seven|Eight)\b/i.test(line), `${f}:${i + 1} names the workbook: ${line.trim().slice(0, 120)}`);
    });
  }
});

test("FORGE examples: the first statement names the role, and each starts with the words for its rule", async () => {
  const { EXAMPLE_PEOPLE } = await import("../src/content/identityExamples");
  const { FORGE_LINES } = await import("../src/content/forgeLines");
  for (const p of EXAMPLE_PEOPLE) {
    assert.ok(p.lines.destination.toLowerCase().includes(p.role), `${p.key} names "${p.role}"`);
    for (const l of FORGE_LINES) assert.ok(p.lines[l.field].startsWith(l.prefix + " "), `${p.key} ${l.field} starts with "${l.prefix}"`);
  }
});
