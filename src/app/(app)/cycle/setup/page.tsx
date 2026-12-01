import { systemPieces } from "@/lib/journey";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { CSSProperties } from "react";
import { requireUser } from "@/lib/auth";
import { setupCycle } from "@/lib/focusData";
import { focusTitle } from "@/lib/focus";
import type { PillarKey } from "@/content/types";
import { getJourney, JOURNEY_STEPS } from "@/lib/journey";
import { db } from "@/lib/db";
import { aiAvailable } from "@/lib/ai";
import { FORGE_LINES } from "@/content/forgeLines";
import { stepsFor, isPlan, FIRST_GUESS, AI_FEELING_NOTE, WHO_FINDS_OUT, FINDS_OUT_ROLES, MENTEE_ROLES, buildPlan } from "@/content/weekOne";
import { RELATIONSHIP_ROLES } from "@/content/program";
import { saveSetupStep, savePlan, addFindsOutPerson } from "@/app/actions/weekOne";
import { PillarMark, PILLAR_FILL } from "@/components/ui";
import { Submit } from "@/components/Submit";
import { SetupWords } from "@/components/SetupWords";
import { SetupShare } from "@/components/SetupShare";

export const metadata = { title: "Plan setup" };


/**
 * Week 1 setup: one question per screen (five to change how I respond, four to build or do something),
 * then the plan, then "Who knows your plan?".
 * Every answer is private. Sending the plan to someone completes setup.
 */
export default async function WeekOneSetup({ searchParams }: { searchParams: Promise<{ step?: string }> }) {
  const u = await requireUser("PARTICIPANT");
  const { step = "1" } = await searchParams;
  const cycle = await setupCycle(u.id);
  if (!cycle) redirect("/cycle/new");
  // In the first session, finishing week 1 setup leads to the last step: a routine that builds the focus into the week.
  // After the focus is set up, the kickoff goes on to build the system, unless it is already built.
  const sys = await systemPieces(u.id);
  const doneHref = sys.daily && sys.weekly && sys.partner ? "/dashboard?setup=done" : "/start?step=4";
  const [profile, people] = await Promise.all([
    db.profile.findUnique({ where: { userId: u.id } }),
    db.relationship.findMany({ where: { ownerId: u.id, active: true }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, role: true, email: true } }),
  ]);
  const ai = aiAvailable() && profile?.aiEnabled !== false;
  const steps = stepsFor(cycle.kind);
  const Q = steps.length;
  const TOTAL = Q + 2; // the questions, the plan, and who knows your plan
  const n = step === "plan" ? Q + 1 : step === "share" ? Q + 2 : Math.min(Math.max(Number(step) || 1, 1), Q);
  // In the kickoff, setup is step 3 of 4 and shows the kickoff's own bar, so there is one progress bar, not two.
  const journey = await getJourney(u.id);
  const kickoff = journey.current !== null;
  const where = n <= Q ? `question ${n} of ${Q}` : n === Q + 1 ? "your plan" : "who knows your plan";
  const bar = kickoff ? (
    <>
      <ol className="mb-3 grid grid-cols-4 gap-1.5" aria-label="Setup steps">
        {JOURNEY_STEPS.map((s, i) => <li key={s.key}><span className={`block h-1.5 rounded-full ${i === 2 ? "bg-heading" : journey.done[s.key] ? "bg-navy" : "bg-line"}`} /><span className="sr-only">Step {i + 1}: {s.label}</span></li>)}
      </ol>
      <div className="mb-8 flex items-center justify-between gap-4 text-sm text-ink-mute">
        <span>Step 3 of 4, {where}</span>
        <Link href="/start?step=3" className="shrink-0 hover:text-ink">Finish later</Link>
      </div>
    </>
  ) : (
    <>
      <div className="flex items-center justify-between text-sm text-ink-mute">
        <span>Plan setup{n <= Q ? `, question ${n} of ${Q}` : ""}</span>
        <Link href="/dashboard" className="hover:text-ink">Finish later</Link>
      </div>
      <div className="mt-2 mb-8 flex gap-1" aria-hidden>{Array.from({ length: TOTAL }, (_, i) => <span key={i} className={`h-1 flex-1 rounded-full ${i < n ? "bg-navy" : "bg-ink/[0.08]"}`} />)}</div>
    </>
  );
  const back = n > 1 ? `/cycle/setup?step=${n - 1 === Q + 1 ? "plan" : n - 1}` : "/cycle";

  // One question per screen.
  if (n <= Q) {
    const s = steps[n - 1];
    const next = n < Q ? `/cycle/setup?step=${n + 1}` : "/cycle/setup?step=plan";
    const tone = s.show === "E" || s.show === "G" ? ({ "--pc": `var(${PILLAR_FILL[s.show].cssVar})` } as CSSProperties) : undefined;
    const lineFor = (k: "E" | "G") => profile?.[FORGE_LINES.find((l) => l.pillar === k)!.field] ?? "";
    return (
      <article style={tone} className="max-w-xl">
        {bar}
        <form action={saveSetupStep}>
          <input type="hidden" name="field" value={s.field} />
          <input type="hidden" name="next" value={next} />
          {/* Start from what the client said: their focus, in their words. */}
          {n === 1 ? (
            <div className="mb-8 rounded-2xl bg-ink/[0.04] px-4 py-4">
              <p className="text-sm text-ink-mute">You said you want to work on</p>
              <p className="mt-1.5 flex items-start gap-2.5 font-serif text-[20px] leading-snug text-heading"><PillarMark k={cycle.pillar as PillarKey} size="sm" />&ldquo;{focusTitle(cycle)}&rdquo;</p>
              <p className="mt-3 text-[15px] text-ink-soft">{isPlan(cycle.kind) ? "Four short questions turn that into one behavior you practice every day. Start with what day 30 looks like." : "Five short questions turn that into a plan. Start with the moment it matters."}</p>
            </div>
          ) : (
            <p className="mb-6 flex items-center gap-2 text-sm text-ink-mute"><PillarMark k={cycle.pillar as PillarKey} size="sm" /><span className="line-clamp-1">You said: &ldquo;{focusTitle(cycle)}&rdquo;</span></p>
          )}
          <p className="section-label" style={tone ? { color: "rgb(var(--pc))" } : undefined}>{s.label}</p>
          <label htmlFor="value" className="mt-2 block font-serif text-[30px] leading-[1.15] tracking-[-0.01em] text-heading">{s.question}</label>
          <p className="mt-2 text-[15px] text-ink-soft">{s.hint}</p>
          {(s.show === "E" || s.show === "G") && lineFor(s.show) && (
            <div className="mt-5 rounded-2xl px-4 py-3.5" style={{ background: "rgb(var(--pc) / 0.08)" }}>
              <p className="section-label" style={{ color: "rgb(var(--pc))" }}>My {s.show} statement</p>
              <p className="mt-1.5 font-serif text-[17px] leading-snug text-heading">{lineFor(s.show)}</p>
            </div>
          )}
          {s.show === "five" && (
            <ul className="mt-5 space-y-2">
              {FORGE_LINES.filter((l) => profile?.[l.field]).map((l) => (
                <li key={l.pillar} className="flex gap-2.5"><PillarMark k={l.pillar} size="sm" /><span className="font-serif text-[16px] leading-snug text-heading">{profile?.[l.field]}</span></li>
              ))}
            </ul>
          )}
          <textarea id="value" name="value" defaultValue={cycle[s.field]} placeholder={s.placeholder} maxLength={1500} className="textarea mt-5 !min-h-[96px]" />
          <span className="chip mt-2">{FIRST_GUESS}</span>
          {!!cycle.seasonMonth && cycle.seasonMonth > 1 && cycle[s.field] && <span className="ml-2 text-xs text-ink-mute">From last month. Change it if it&apos;s different now.</span>}
          {ai && <SetupWords field={s.field} note={s.field === "feeling" ? AI_FEELING_NOTE : undefined} />}
          <div className="mt-10 flex items-center justify-between">
            <Link href={back} className="text-[15px] btn-link">Back</Link>
            <Submit>Next</Submit>
          </div>
        </form>
      </article>
    );
  }

  // The plan, built from the answers. The client can change the wording.
  if (n === Q + 1) {
    const draft = cycle.plan || buildPlan(cycle);
    return (
      <article className="max-w-xl">
        {bar}
        <form action={savePlan}>
          <p className="section-label">My plan for 30 days</p>
          {draft ? (
            <>
              <label htmlFor="plan" className="sr-only">My plan</label>
              <textarea id="plan" name="plan" defaultValue={draft} maxLength={1500} rows={Math.max(4, Math.ceil(draft.length / 24) + 1)} className="textarea mt-3 !min-h-0 resize-none !bg-transparent !border-transparent hover:!border-line focus:!bg-surface font-serif !text-[24px] !leading-[1.35] text-heading" />
              <p className="mt-2 text-[15px] text-ink-soft">Built from your answers. Tap to change the wording until it sounds like you.</p>
              <span className="chip mt-2">{FIRST_GUESS}</span>
            </>
          ) : (
            <p className="mt-3 text-[15px] text-ink-soft">{isPlan(cycle.kind) ? "Answer what day 30 looks like and what you'll do first." : "Answer when it happens and what you'll do instead first."} <Link href="/cycle/setup?step=1" className="btn-link">Go to the first question</Link></p>
          )}
          <div className="mt-10 flex items-center justify-between">
            <Link href={back} className="text-[15px] btn-link">Back</Link>
            {draft && <Submit>Looks right</Submit>}
          </div>
        </form>
      </article>
    );
  }

  // Who knows your plan? At least one person from My council.
  const findsOut = people.filter((p) => (FINDS_OUT_ROLES as readonly string[]).includes(p.role));
  const mentees = people.filter((p) => (MENTEE_ROLES as readonly string[]).includes(p.role));
  return (
    <article className="max-w-xl">
      {bar}
      <p className="section-label">Discipline by Design</p>
      <h1 className="mt-2 h1">{WHO_FINDS_OUT.title}</h1>
      {findsOut.length ? (
        <>
          <p className="mt-2 mb-5 text-[15px] text-ink-soft">{WHO_FINDS_OUT.hint}</p>
          <SetupShare people={findsOut} mentees={mentees} plan={cycle.plan} answers={cycle}
            initial={{ to: cycle.partnerId, feeling: cycle.shareFeeling, old: cycle.shareOld, gap: cycle.shareGap }} doneHref={doneHref} />
        </>
      ) : (
        <>
          <p className="mt-5 text-[18px] font-semibold leading-snug text-heading">{WHO_FINDS_OUT.empty}</p>
          <p className="mt-3 text-[15px] text-ink-soft">{WHO_FINDS_OUT.emptyHint}</p>
          <form action={addFindsOutPerson} className="mt-6 space-y-3">
            <input name="name" required maxLength={120} placeholder="Name" aria-label="Name" className="input" />
            <fieldset className="grid grid-cols-2 gap-2">
              <legend className="sr-only">Role</legend>
              {FINDS_OUT_ROLES.map((r, i) => (
                <label key={r} className="cursor-pointer">
                  <input type="radio" name="role" value={r} defaultChecked={i === 0} className="peer sr-only" />
                  <span className="option text-center !py-3 text-[15px]">{RELATIONSHIP_ROLES[r]}</span>
                </label>
              ))}
            </fieldset>
            <div className="pt-4 flex items-center justify-between">
              <Link href={back} className="text-[15px] btn-link">Back</Link>
              <Submit>Add and continue</Submit>
            </div>
          </form>
        </>
      )}
      {findsOut.length > 0 && <p className="mt-10"><Link href={back} className="text-[15px] btn-link">Back</Link></p>}
    </article>
  );
}
