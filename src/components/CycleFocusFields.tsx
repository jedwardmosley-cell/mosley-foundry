"use client";
import { useState } from "react";
import type { PillarKey } from "@/content/types";
import { CYCLE_FOCUS } from "@/content/options";
import { PLAN_KIND, OPPORTUNITY_IS } from "@/content/weekOne";
import { TERMS } from "@/content/names";
import { PillarMark } from "./ui";
import { Picks } from "./Picks";

/**
 * Choosing a development opportunity, driven by My statement: what you'll work on for 30 days to live it out,
 * in your words. Four questions then turn it into a plan, the same four for any opportunity.
 * Which of the five FORGE statements it serves is optional: an opportunity doesn't have to belong to one rule.
 */
export function CycleFocusFields({ pillars, initial = "", initialTitle = "", initialFocus = "", statement = "", ideas = [], gap = "" }: {
  pillars: { key: PillarKey; name: string }[]; initial?: PillarKey | ""; initialTitle?: string;
  /** What I'll do, carried in from feedback, a coach or last month. It starts the second question. */ initialFocus?: string;
  /** My statement: the opportunity starts from it. */ statement?: string;
  /** Ideas for the person's seat. */ ideas?: string[];
  /** The widest gap in Where I am, when the person has asked to work on it. */ gap?: PillarKey | "";
}) {
  const [pillar, setPillar] = useState<PillarKey | "">(initial);
  const nameOf = (k: string) => pillars.find((p) => p.key === k)?.name ?? "";
  const groups = [
    ...(ideas.length ? [{ label: "For your seat", options: ideas }] : []),
    ...(pillar ? [{ label: `For ${nameOf(pillar)}`, options: CYCLE_FOCUS[pillar].options }] : []),
  ];
  return (
    <>
      {statement && (
        <div className="rounded-2xl bg-ink/[0.04] px-4 py-3.5">
          <p className="text-[13px] text-ink-mute">My statement</p>
          <p className="mt-1 font-serif text-[17px] leading-snug text-heading line-clamp-4">{statement}</p>
        </div>
      )}
      <div className="rounded-2xl border border-line px-4 py-3.5">
        <p className="text-[15px] font-medium text-heading">{OPPORTUNITY_IS.line}</p>
        <p className="mt-1 text-sm text-ink-soft">{OPPORTUNITY_IS.how}</p>
        <p className="mt-2 text-sm text-ink-soft">&ldquo;{OPPORTUNITY_IS.example.from}&rdquo; becomes &ldquo;{OPPORTUNITY_IS.example.to}.&rdquo;</p>
      </div>
      <div>
        <label htmlFor="title" className="label">What will you work on for the next 30 days to live this out?</label>
        <input id="title" name="title" required maxLength={160} defaultValue={initialTitle} placeholder="Make time with my kids four evenings a week" className="input" />
        {gap && pillar !== gap && (
          <button type="button" onClick={() => setPillar(gap)} className="mt-2 block text-left text-sm btn-link">Your widest gap in Where I am is {nameOf(gap)}. See ideas for it</button>
        )}
        {groups.length > 0 && <div className="mt-2" key={pillar}><Picks list={{ status: "draft", options: [] }} groups={groups} target="title" folded="Ideas" /></div>}
      </div>

      <fieldset>
        <legend className="label">Which rule does this serve? <span className="font-sans text-[14px] text-ink-mute">(optional)</span></legend>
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

      <input type="hidden" name="kind" value={PLAN_KIND} />
      <input type="hidden" name="focus" value={initialFocus} />
      <p className="text-sm text-ink-soft">
        Next, four short questions turn your {TERMS.opportunity} into a plan: what day 30 looks like, what you&apos;ll do differently, what gets in the way, and what you&apos;ll do then.
        {initialFocus && <> You&apos;ll start from: <span className="text-ink">{initialFocus}</span></>}
      </p>
    </>
  );
}
