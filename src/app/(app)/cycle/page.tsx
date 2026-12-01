import Link from "next/link";
import { ReadTheBook } from "@/components/ReadTheBook";
import { requireUser } from "@/lib/auth";
import { checkInsFor } from "@/lib/focusData";
import { getJourney, JOURNEY_STEPS } from "@/lib/journey";
import { db } from "@/lib/db";
import { getContent } from "@/content";
import { cycleWeeks, cyclePosition, practiceSummary, CYCLE_TEMPLATES } from "@/lib/cycle";
import { saveWeek, completeCycle, skipWeekSend } from "@/app/actions/participant";
import { dayThirtyMessage } from "@/content/weekOne";
import { ShareSend } from "@/components/ShareSend";
import { activeSeason, nextMonth } from "@/lib/season";
import { DAY30_DECISIONS, DAY30_CHOICES, CHECKIN_STATUS, SEASON_LENGTH } from "@/content/program";
import { addDays, fmt, ymd } from "@/lib/dates";
import type { PillarKey } from "@/content/types";
import { PageHeader, Card, PillarMark, Empty, Field, Source, PILLAR_FILL, fillFor } from "@/components/ui";
import { Submit } from "@/components/Submit";

export const metadata = { title: "30-Day Cycle" };

export default async function CyclePage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const u = await requireUser("PARTICIPANT");
  const { id } = await searchParams;
  const { pack } = await getContent();
  // One focus at a time: the one asked for, else the first focus in progress.
  const cycle =
    (id ? await db.developmentCycle.findFirst({ where: { id, userId: u.id, status: "ACTIVE" } }) : null) ??
    (await db.developmentCycle.findFirst({ where: { userId: u.id, status: "ACTIVE" }, orderBy: [{ slot: "asc" }, { startDate: "desc" }] }));
  const past = await db.developmentCycle.findMany({ where: { userId: u.id, status: { not: "ACTIVE" } }, orderBy: { startDate: "desc" }, take: 5 });
  if (!cycle) {
    const season = await activeSeason(u.id);
    const month = season ? nextMonth(season.cycles.length) : null;
    return (
      <>
        <PageHeader eyebrow="Discipline by Design, 30 days" title={season ? (month ? `Month ${month} of my season` : "My season is done") : "No active cycle"} />
        {season && month && <Empty title={`Start month ${month}`} href="/cycle/new" cta="Start">Pick the rule and the behavior for the next 30 days.</Empty>}
        {season && !month && <Empty title="Review your season" href="/season" cta="Open Wheel Alignment">Three months are done. Look back, then decide what comes next.</Empty>}
        {!season && <Empty title="Choose your focus" href="/focus" cta="Open the Windshield">One or two things to work on, each for 30 days. That's it.</Empty>}
        {past.length > 0 && <PastCycles past={past} />}
      </>
    );
  }
  const { weeks, decide } = cycleWeeks(cycle.template, pack);
  const pos = cyclePosition(cycle.startDate);
  const p = pack.pillars.find((x) => x.key === (cycle.pillar as PillarKey)) ?? { key: "" as PillarKey, name: "" };
  const [checkIns, journey] = await Promise.all([checkInsFor(cycle), getJourney(u.id)]);
  // The daily check-in opens after the kickoff, so until then this page points to the next kickoff step.
  const kickoffStep = journey.current ? JOURNEY_STEPS.findIndex((st) => st.key === journey.current) + 1 : 0;
  const others = await db.developmentCycle.count({ where: { userId: u.id, status: "ACTIVE", NOT: { id: cycle.id } } });
  const byDate = new Map(checkIns.map((c) => [c.date, c]));
  const notes = JSON.parse(cycle.weekNotes) as Record<string, string>;
  const wstat = JSON.parse(cycle.weekStatus) as Record<string, string>;
  const sum = practiceSummary(checkIns);
  // Day 30: offer to send the statement and the result to the person who found out in week 1.
  const partner = cycle.partnerId ? await db.relationship.findFirst({ where: { id: cycle.partnerId, ownerId: u.id, active: true } }) : null;
  const planPartner = partner;
  const profileRow = partner ? await db.profile.findUnique({ where: { userId: u.id }, select: { forgeStatement: true } }) : null;
  const sentKinds = new Set((JSON.parse(cycle.sharedLog || "[]") as { kind: string }[]).map((x) => x.kind));
  const skipped = !!(JSON.parse(cycle.weekAnswers || "{}") as Record<string, { skipSend?: boolean }>)["30"]?.skipSend;
  const day30Text = dayThirtyMessage(profileRow?.forgeStatement || "", sum.done + sum.partial);

  return (
    <>
      <PageHeader eyebrow={cycle.seasonMonth ? `Season, month ${cycle.seasonMonth} of ${SEASON_LENGTH}` : "Discipline by Design, 30 days"} title={`Day ${pos.day} of 30`}>
        <span className="inline-flex items-center gap-2"><PillarMark k={p.key} size="sm" /> {cycle.title || cycle.focus || p.name}</span>
        {others > 0 && <Link href="/focus" className="ml-3 text-sm btn-link">Both focuses</Link>}
        {cycle.seasonMonth && <Link href="/season" className="ml-3 text-sm btn-link">See the season</Link>}
      </PageHeader>

      {/* My plan for these 30 days, from week 1 setup. Until it is done, the way in is here. */}
      {cycle.setupDoneAt && cycle.plan ? (
        <Card className="mb-5">
          <p className="section-label">My plan for 30 days</p>
          <p className="mt-2 font-serif text-[20px] leading-snug text-heading">{cycle.plan}</p>
          <p className="mt-3 text-sm text-ink-soft">
            {planPartner ? <>{planPartner.name.split(" ")[0]} checks on me. </> : null}
            {pos.week >= 2 && !pos.finished ? <>This week&apos;s question is in <Link href="/reflect" className="btn-link">the Mirrors</Link>. </> : null}
            <Link href="/cycle/setup?step=1" className="btn-link">Change my answers</Link>
          </p>
        </Card>
      ) : !pos.finished && (
        <Link href={`/cycle/setup?step=${cycle.plan ? "share" : !cycle.situation ? 1 : !cycle.feeling ? 2 : !cycle.oldResponse ? 3 : !cycle.newResponse ? 4 : !cycle.gap ? 5 : "plan"}`} className="card mb-5 flex items-center gap-4 !py-5 transition hover:-translate-y-0.5">
          <span className="flex-1">
            <span className="block text-[16px] font-medium text-heading">{cycle.situation ? "Finish your week 1 setup" : "Start your week 1 setup"}</span>
            <span className="block text-sm text-ink-soft">Five short questions: the moment you want to change, what you feel, what you usually do, what you&apos;ll do instead, and what makes it hard. Then your plan, and who finds out.</span>
          </span>
          <span aria-hidden className="text-ink-mute">›</span>
        </Link>
      )}

      <Card>
        <div className="grid grid-cols-10 gap-1.5" role="img" aria-label={`${sum.done} done, ${sum.partial} partial, ${sum.notYet} not yet`}>
          {Array.from({ length: 30 }, (_, i) => {
            const date = ymd(addDays(cycle.startDate, i));
            const c = byDate.get(date);
            const isToday = i + 1 === pos.day && !pos.finished;
            const tone = c?.status === "DONE" ? `${fillFor(p.key).full} text-white` : c?.status === "PARTIAL" ? `${fillFor(p.key).part} text-ink` : c?.status === "NOT_YET" ? "bg-line" : "bg-surface";
            return <span key={i} title={`Day ${i + 1}${c ? `: ${CHECKIN_STATUS[c.status as keyof typeof CHECKIN_STATUS]}` : ""}`} className={`aspect-square rounded-md border border-line text-[10px] flex items-center justify-center ${tone} ${isToday ? "ring-2 ring-heading/40" : ""}`}>{i + 1}</span>;
          })}
        </div>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span className="muted">{sum.done} done, {sum.partial} partial, {sum.notYet} not yet</span>
          {!pos.finished && (kickoffStep
            ? <Link href={`/start?step=${kickoffStep}`} className="btn-link">Next: {JOURNEY_STEPS[kickoffStep - 1].next.toLowerCase()}</Link>
            : <Link href="/dashboard" className="btn-link">Check in today</Link>)}
        </div>
      </Card>

      {weeks.filter((w) => w.week === pos.week && !pos.finished).map((w) => (
        <Card key={w.week} className="mt-5 border-navy/40">
          <p className="eyebrow">This week</p>
          <h2 className="h2 mt-1">Week {w.week}: {w.phase}</h2>
          <p className="mt-2 text-[15px] leading-relaxed">{w.work}</p>
          <WeekForm cycleId={cycle.id} week={w.week} status={wstat[w.week]} note={notes[w.week]} />
        </Card>
      ))}

      <Card className="mt-5 !p-0">
        <ul className="divide-y divide-line">
          {weeks.filter((w) => !(w.week === pos.week && !pos.finished)).map((w) => {
            const past = w.week < pos.week || pos.finished;
            const st = wstat[w.week] as keyof typeof CHECKIN_STATUS | undefined;
            return (
              <li key={w.week}>
                <details className="px-5 py-3.5">
                  <summary className={`cursor-pointer flex items-center justify-between gap-3 ${past ? "" : "text-ink-mute"}`}>
                    <span className="text-[15px]">Week {w.week}: {w.phase}</span>
                    <span className="text-xs text-ink-mute">{past ? (st ? CHECKIN_STATUS[st] : "Not logged") : "Coming up"}</span>
                  </summary>
                  <p className="mt-2 text-sm text-ink-soft">{w.work}</p>
                  {past && <WeekForm cycleId={cycle.id} week={w.week} status={wstat[w.week]} note={notes[w.week]} />}
                </details>
              </li>
            );
          })}
          <li>
            {pos.day >= 28 || pos.finished ? (
              <div className="px-5 py-4">
                <p className="eyebrow">Wheel Alignment, day 30</p>
                {decide && <p className="mt-2 text-[15px] leading-relaxed">{decide}</p>}
                <ReadTheBook kind="deeper" className="mt-2" />
                {partner && (pos.day >= 30 || pos.finished) && !sentKinds.has("day30") && !skipped && (
                  <div className="mt-4 rounded-2xl bg-ink/[0.04] px-4 py-4">
                    <p className="font-sans font-extrabold text-[20px] leading-tight text-heading">Send your 30 days to {partner.name.split(" ")[0]}?</p>
                    <p className="mt-2 whitespace-pre-line text-[15px]">{day30Text}</p>
                    <div className="mt-3 flex items-center gap-5">
                      <ShareSend message={day30Text} to={partner.id} email={partner.email} kind="day30" label="Send" />
                      <form action={skipWeekSend}><input type="hidden" name="week" value="30" /><button className="text-[15px] btn-link">Not now</button></form>
                    </div>
                  </div>
                )}
                <form action={completeCycle} className="mt-4 space-y-4">
                  <input type="hidden" name="id" value={cycle.id} />
                  <fieldset className="space-y-2">
                    <legend className="label">Your answer</legend>
                    {DAY30_CHOICES[!cycle.seasonMonth ? "none" : cycle.seasonMonth >= SEASON_LENGTH ? "lastMonth" : "midSeason"].map((k, i, all) => (
                      <label key={k} className="flex items-center gap-2 text-[15px]"><input type="radio" name="decision" value={k} required defaultChecked={all.length === 1} className="accent-navy" />{DAY30_DECISIONS[k]}</label>
                    ))}
                  </fieldset>
                  <details>
                    <summary className="cursor-pointer text-sm text-link">Write a final review <span className="text-ink-mute">(optional)</span></summary>
                    <p className="mt-2 text-xs text-ink-mute">What did you practice? What evidence do you have that anything changed? What surprised you?</p>
                    <textarea name="finalReview" aria-label="Final review" className="textarea min-h-[120px] mt-2" maxLength={6000} />
                  </details>
                  <div className="flex flex-wrap gap-3">
                    <Submit>Finish these 30 days</Submit>
                    <Link href={`/assessment?retake=${cycle.id}`} className="btn-quiet">Take Where I am again first</Link>
                  </div>
                </form>
              </div>
            ) : (
              <details className="px-5 py-3.5">
                <summary className="cursor-pointer flex items-center justify-between gap-3 text-ink-mute">
                  <span className="text-[15px]">Wheel Alignment, day 30</span><span className="text-xs">Opens on day 28</span>
                </summary>
                {decide && <p className="mt-2 text-sm text-ink-soft">{decide}</p>}
              </details>
            )}
          </li>
        </ul>
      </Card>
      {past.length > 0 && <PastCycles past={past} />}
    </>
  );
}

function PastCycles({ past }: { past: { id: string; pillar: string; title: string; startDate: Date; status: string; decision: string }[] }) {
  return (
    <Card className="mt-6">
      <p className="eyebrow">Earlier cycles</p>
      <ul className="mt-2 divide-y divide-line">
        {past.map((c) => (
          <li key={c.id} className="py-2 flex justify-between text-[15px]">
            <span>{c.title || c.pillar}, {fmt(c.startDate, { month: "short", day: "numeric", year: "numeric" })}</span>
            <span className="muted text-sm">{c.status === "COMPLETED" ? DAY30_DECISIONS[c.decision as keyof typeof DAY30_DECISIONS] ?? "Completed" : "Stopped"}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const WEEK_NOTE = ["What I observed", "What shifted", "What the feedback revealed", "What changed in how I see the work"];

function WeekForm({ cycleId, week, status, note }: { cycleId: string; week: number; status?: string; note?: string }) {
  return (
    <form action={saveWeek} className="mt-4 space-y-3">
      <input type="hidden" name="id" value={cycleId} />
      <input type="hidden" name="week" value={week} />
      <div className="flex flex-wrap items-center gap-4">
        <span className="text-sm">Did I do it?</span>
        {Object.entries(CHECKIN_STATUS).map(([k, v]) => (
          <label key={k} className="flex items-center gap-1.5 text-sm"><input type="radio" name="status" value={k} defaultChecked={status === k} className="accent-navy" />{v}</label>
        ))}
      </div>
      <details open={!!note}>
        <summary className="cursor-pointer text-sm text-link">{WEEK_NOTE[week - 1] ?? "Notes"}</summary>
        <textarea name="note" aria-label="Week notes" defaultValue={note} className="textarea mt-2" maxLength={4000} />
      </details>
      <Submit className="btn-quiet">Save week {week}</Submit>
    </form>
  );
}
