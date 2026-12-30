import { test } from "node:test";
import assert from "node:assert/strict";
import { accessFor, membershipStartsOn, trialEnd, daysLeft, type AccessInput } from "../src/lib/membership";

const D = (s: string) => new Date(`${s}T12:00:00Z`);
const base: AccessInput = { now: D("2027-03-01"), startsOn: D("2027-01-01"), signedUp: D("2027-02-01"), firstCycleStart: null, sponsored: false, sub: null };

test("with no start date set, nobody is asked to pay", () => {
  assert.equal(membershipStartsOn(undefined), null);
  assert.equal(membershipStartsOn("soon"), null);
  assert.equal(accessFor({ ...base, startsOn: null, now: D("2030-01-01") }).state, "OPEN");
  assert.equal(accessFor({ ...base, now: D("2026-12-31") }).state, "OPEN");
  assert.equal(membershipStartsOn("2027-01-15")?.toISOString(), "2027-01-15T00:00:00.000Z");
});

test("the trial is the first 30-day opportunity", () => {
  // No opportunity started: 30 days from sign-up.
  assert.equal(trialEnd(base).toISOString(), D("2027-03-03").toISOString());
  // Started a week after sign-up: 30 days from that start.
  assert.equal(trialEnd({ ...base, firstCycleStart: D("2027-02-08") }).toISOString(), D("2027-03-10").toISOString());
  // Never past 60 days from sign-up.
  assert.equal(trialEnd({ ...base, firstCycleStart: D("2027-03-25") }).toISOString(), D("2027-04-02").toISOString());
});

test("people already in the app get 30 fresh days from the start date", () => {
  const old = { ...base, signedUp: D("2026-06-01"), firstCycleStart: D("2026-06-02") };
  assert.equal(trialEnd(old).toISOString(), D("2027-01-31").toISOString());
  assert.equal(accessFor({ ...old, now: D("2027-01-30") }).state, "TRIAL");
  assert.equal(accessFor({ ...old, now: D("2027-02-01") }).state, "LOCKED");
});

test("after the trial: locked, unless paid up or sponsored", () => {
  const late = { ...base, now: D("2027-04-01") };
  assert.equal(accessFor(late).state, "LOCKED");
  assert.equal(accessFor({ ...late, sponsored: true }).state, "SPONSORED");
  assert.equal(accessFor({ ...late, sub: { status: "active", paidThrough: D("2027-05-01") } }).state, "MEMBER");
  // Stripe retrying a failed card keeps it open.
  assert.equal(accessFor({ ...late, sub: { status: "past_due", paidThrough: D("2027-03-20") } }).state, "MEMBER");
  // Cancelled: open through the time paid for, then locked.
  assert.equal(accessFor({ ...late, sub: { status: "canceled", paidThrough: D("2027-04-10") } }).state, "MEMBER");
  assert.equal(accessFor({ ...late, sub: { status: "canceled", paidThrough: D("2027-03-20") } }).state, "LOCKED");
  // A checkout that never finished doesn't count.
  assert.equal(accessFor({ ...late, sub: { status: "", paidThrough: null } }).state, "LOCKED");
});

test("days left counts today", () => {
  assert.equal(daysLeft(D("2027-03-03"), D("2027-03-01")), 2);
  assert.equal(daysLeft(D("2027-03-03"), D("2027-03-04")), 0);
});
