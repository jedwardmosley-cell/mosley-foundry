"use client";
import { useState } from "react";
import type { PillarKey } from "@/content/types";
import { CYCLE_FOCUS } from "@/content/options";
import { FOCUS_KINDS, type FocusKind } from "@/content/weekOne";
import { PillarMark } from "./ui";
import { Picks } from "./Picks";

/**
 * Choosing a focus, driven by My statement: what you'll work on for 30 days to live it out, in your words.
 * Then the kind of focus (change how I respond, or build or do something), which decides the setup questions.
 * Which of the five lines it serves is optional: a focus doesn't have to belong to one rule.
 */
export function CycleFocusFields({ pillars, initial = "", initialTitle = "", initialFocus = "", identityBehavior = "", statement = "", ideas = [], initialKind = "BUILD" }: {
  pillars: { key: PillarKey; name: string }[]; initial?: PillarKey | ""; initialTitle?: string; initialFocus?: string; identityBehavior?: string;
  /** My statement: the focus starts from it. */ statement?: string;
  /** Focus ideas for the person's seat. */ ideas?: string[];
  initialKind?: FocusKind;
}) {
  const [pillar, setPillar] = useState<PillarKey | "">(initial);
  const [kind, setKind] = useState<FocusKind>(initialKind);
  const name = pillars.find((p) => p.key === pillar)?.name ?? "";
  const groups = [
    ...(ideas.length ? [{ label: "For your seat", options: ideas }] : []),
    ...(pillar ? [{ label: `For ${name}`, options: CYCLE_FOCUS[pillar].options }] : []),
  ];
  return (
    <>
      {statement && (
        <div className="rounded-2xl bg-ink/[0.04] px-4 py-3.5">
          <p className="text-[13px] text-ink-mute">My statement</p>
          <p className="mt-1 font-serif text-[17px] leading-snug text-heading line-clamp-4">{statement}</p>
        </div>
      )}
      <div>
        <label htmlFor="title" className="label">What will you work on for the next 30 days to live this out?</label>
        <input id="title" name="title" required maxLength={160} defaultValue={initialTitle} placeholder="Make time with my kids four evenings a week" className="input" />
        {groups.length > 0 && <div className="mt-2" key={pillar}><Picks list={{ status: "draft", options: [] }} groups={groups} target="title" folded="Ideas" /></div>}
      </div>

      <fieldset>
        <legend className="label">What kind of focus is it?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {(Object.keys(FOCUS_KINDS) as FocusKind[]).map((k) => (
            <label key={k} className="cursor-pointer">
              <input type="radio" name="kind" value={k} checked={kind === k} onChange={() => setKind(k)} className="peer sr-only" />
              <span className="option !block !px-4 !py-3 text-left">
                <span className="block text-[15px] font-medium text-heading">{FOCUS_KINDS[k].label}</span>
                <span className="mt-0.5 block text-[13px] leading-snug text-ink-soft">{FOCUS_KINDS[k].line}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset>
        <legend className="label">Which of your lines does this serve? <span className="font-sans text-[14px] text-ink-mute">(optional)</span></legend>
        <div className="grid grid-cols-6 gap-2">
          {pillars.map((p) => (
            <label key={p.key} className="cursor-pointer">
              <input type="radio" name="pillar" value={p.key} checked={pillar === p.key} onChange={() => setPillar(p.key)} className="peer sr-only" />
              <span className="option !flex flex-col items-center gap-1 !px-0 !py-3">
                <PillarMark k={p.key} size="sm" /><span className="text-[11px] text-center leading-tight px-1">{p.name}</span>
              </span>
            </label>
          ))}
          <label className="cursor-pointer">
            <input type="radio" name="pillar" value="" checked={pillar === ""} onChange={() => setPillar("")} className="peer sr-only" />
            <span className="option !flex h-full flex-col items-center justify-center gap-1 !px-0 !py-3"><span className="text-[11px] text-center leading-tight px-1">More than one</span></span>
          </label>
        </div>
      </fieldset>

      {/* The behavior comes from the setup questions. One carried in (from EQ-i, the Vehicle Controls or last month) starts the new response. */}
      <input type="hidden" name="focus" value={initialFocus || identityBehavior} />
      <p className="text-sm text-ink-soft">
        {kind === "BUILD"
          ? "Next, four short questions: what day 30 looks like, the first step this week, what you'll do each week, and what could get in the way."
          : "Next, five short questions name the moment you want to change and what you'll do instead."}
        {kind === "RESPOND" && (initialFocus || identityBehavior) && <> You&apos;ll start from: <span className="text-ink">{initialFocus || identityBehavior}</span></>}
      </p>
    </>
  );
}
