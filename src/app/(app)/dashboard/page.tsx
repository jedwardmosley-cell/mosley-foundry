import { FaithCheckIn } from "@/components/FaithCheckIn";
import { Submit } from "@/components/Submit";
import { setCommitmentsDone, logRoutine, logFast } from "@/app/actions/participant";
import { stoppingWords, STOPPING_COMMON } from "@/content/stopping";
import { isRunning } from "@/lib/fastRecord";
import { ROUTINE_ANSWERS } from "@/content/routineRecord";
import { todayIn } from "@/lib/zone";
import { AGREED_WORDS } from "@/content/agreed";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { loadParticipant } from "@/lib/participant";
import { getContent } from "@/content";
import { cycleWeeks, cyclePosition } from "@/lib/cycle";
import { fmt, daysBetween, mondayOf, ymd } from "@/lib/dates";
import { fmtIn, SESSION_TIME } from "@/lib/zone";
import { db } from "@/lib/db";
import { todayHeadline } from "@/lib/todayHeadline";
import { getJourney, JOURNEY_STEPS } from "@/lib/journey";
import { withArticle } from "@/content/whoIAm";
import type { PillarKey } from "@/content/types";
import { CheckInForm, type CheckInFocus } from "@/components/CheckInForm";
import { CenterLine } from "@/components/CenterLine";
import { setupStep, focusTitle, MAX_FOCUSES } from "@/lib/focus";
import { Icon, type IconName } from "@/components/Icon";
import { SystemMap } from "@/components/SystemMap";
import { systemMapNodes } from "@/lib/systemMap";
import { scheduleOf, timeToText } from "@/lib/schedule";
import { CHAPTER_WORDS, CHAPTER_PLAN } from "@/content/chapters";
import { bookChapters, chapterState, chaptersDue, nextMonday } from "@/lib/chapters";
import { bookFor } from "@/content/book";
import { startChapters, laterChapters, unlockChapters } from "@/app/actions/chapters";

export const metadata = { title: "Today" };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ setup?: string; checked?: string }> }) {
  const { setup, checked } = await searchParams;
  const u = await requireUser("PARTICIPANT");
  const [d, journey] = await Promise.all([loadParticipant(u.id), getJourney(u.id)]);
  if (!d.profile?.onboardedAt) redirect("/onboarding");
  // The daily check-in opens once the whole kickoff is done: who, where, the focus and a routine.
  const kickoffStep = journey.current ? JOURNEY_STEPS.findIndex((s) => s.key === journey.current) + 1 : 0;
  const kickoff = kickoffStep ? JOURNEY_STEPS[kickoffStep - 1] : null;
  const { pack } = await getContent();
  const pillarKey = (d.profile.priorityPillar ?? d.cycle?.pillar) as PillarKey | undefined;
  const p = pillarKey ? pack.pillars.find((x) => x.key === pillarKey) : null;
  // Today's check-in: every focus still in its 30 days, with equal weight, and one save for the day.
  const inProgress: CheckInFocus[] = d.focuses
    .map((f) => ({ f, p: cyclePosition(f.startDate) }))
    .filter(({ p }) => !p.finished)
    .map(({ f, p }) => ({ slot: (f.slot === 2 ? 2 : 1) as 1 | 2, id: f.id, title: focusTitle(f), plan: f.plan, day: p.day, pillar: f.pillar, status: !d.todayCheckIn ? "" : f.slot === 2 ? d.todayCheckIn.status2 : d.todayCheckIn.status }));
  const finishedFocuses = d.focuses.filter((f) => cyclePosition(f.startDate).finished);
  // With one development opportunity in progress, Today shows its 30 days as an arc.
  const solo = inProgress.length === 1 ? d.focuses.find((f) => f.id === inProgress[0].id) ?? null : null;
  const soloPos = solo ? cyclePosition(solo.startDate) : null;
  const notSetUp = d.focuses.find((f) => !f.setupDoneAt) ?? null;
  const pos = d.cycle ? cyclePosition(d.cycle.startDate) : null;
  const week = d.cycle && pos ? cycleWeeks(d.cycle.template, pack).weeks[pos.week - 1] : null;

  // Items the coach has put in front of this person. They live on the Coaching page; this makes them hard to miss.
  const now = new Date();
  const openExercises = d.exercises.filter((x) => x.status !== "DONE").slice(0, 5);
  const nextSession = [...d.sessions].reverse().find((x) => x.scheduledAt >= now) ?? null;
  // The latest agreement shows until the client marks it done.
  const latestAgreed = d.sessions.find((x) => x.scheduledAt < now && x.commitments) ?? null;
  const lastCommitments = latestAgreed && !latestAgreed.commitmentsDoneAt ? latestAgreed : null;


  const statement = d.profile.forgeStatement || d.identity?.becoming || d.profile.destination || "";
  // What they said in last week's Mirrors this week needs.
  const lastWeek = await db.weeklyReflection.findUnique({ where: { userId_weekOf: { userId: u.id, weekOf: mondayOf(new Date(Date.now() - 7 * 864e5)) } }, select: { nextWeek: true } });
  const thisWeekNeeds = lastWeek?.nextWeek?.trim() ?? "";
  const dueSoon = d.relationships.filter((r) => r.nextCheckIn && daysBetween(new Date(), r.nextCheckIn) <= 2).slice(0, 3);
  const coachItems = [
    nextSession && { key: "s", href: "/coaching", icon: "clock", kind: "Session", text: `With ${nextSession.coach.name.split(" (")[0]}`, side: fmtIn(nextSession.scheduledAt, d.profile.timezone, SESSION_TIME) },
    ...openExercises.map((x) => ({ key: x.id, href: "/coaching", icon: "pencil", kind: "Exercise", text: x.title, side: x.dueOn ? `Due ${fmt(x.dueOn)}` : "New" })),
    lastCommitments && { key: "c", href: "/coaching", icon: "check", kind: "You agreed", text: lastCommitments.commitments, side: fmt(lastCommitments.scheduledAt), doneId: lastCommitments.id },
  ].filter(Boolean) as { key: string; href: string; icon: IconName; kind: string; text: string; side: string; doneId?: string }[];

  const head = todayHeadline({ cycle: !!(d.cycle && pos), finished: !!pos?.finished, day: pos?.day ?? 0 });
  // Two development opportunities: each shows its own day below, so the headline belongs to neither.
  if (!kickoffStep && inProgress.length > 1) Object.assign(head, { title: "Today.", line: "Practice your plans, then check in. A few taps is enough." });
  if (kickoffStep) Object.assign(head, { mood: "start", label: `Getting started, step ${kickoffStep} of 4`, title: "Build your system first", line: kickoff?.key === "road" && journey.roadMissing.length ? `Still needed: ${journey.roadMissing.join(", ")}. Your daily check-in opens once your system is set up.` : "Your daily check-in opens once your system is set up." });
  // The rest of today, beyond the check-in: routines set for this weekday, people who are due, and the weekly look back.
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(new Date().toLocaleDateString("en-US", { weekday: "short", timeZone: d.profile.timezone || "UTC" }));
  const routinesToday = d.commitments
    .filter((c) => c.active && (c.cadence === "DAILY" || c.cadence === "WEEKLY"))
    .map((c) => ({ c, sc: scheduleOf(c) }))
    .filter(({ sc }) => sc.days.includes(weekday))
    .sort((a, b) => (a.sc.time || "99").localeCompare(b.sc.time || "99"));
  // What the client already said about today's routines. No row means no answer yet.
  const todayLogs = routinesToday.length ? await db.routineLog.findMany({ where: { userId: u.id, date: todayIn(d.profile.timezone).date }, select: { commitmentId: true, did: true } }) : [];
  const saidToday = new Map(todayLogs.map((l) => [l.commitmentId, l.did]));
  // What they're stopping, running today, with today's answer if given.
  const todayYmd = todayIn(d.profile.timezone).date;
  const stopping = stoppingWords(u.edition);
  const fastsToday = (await db.fast.findMany({ where: { userId: u.id, endedOn: "", startsOn: { lte: todayYmd } }, orderBy: { createdAt: "asc" }, include: { logs: { where: { date: todayYmd }, select: { kept: true } } } }))
    .filter((f) => isRunning(f, todayYmd));
  const peopleDue = d.relationships.filter((r) => r.nextCheckIn && daysBetween(new Date(), r.nextCheckIn) <= 0);
  const agenda = [
    ...routinesToday.map(({ c, sc }) => ({ key: c.id, href: `/road#area-${c.area}`, kind: "Routine", text: c.title, side: timeToText(sc.time), routine: { id: c.id, did: saidToday.get(c.id) } })),
    ...fastsToday.map((f) => ({ key: f.id, href: "/road?open=stopping#stopping", kind: stopping.kind, text: f.title, side: f.endsOn ? `${STOPPING_COMMON.endsOn} ${fmt(new Date(`${f.endsOn}T12:00:00`))}` : "", fast: { id: f.id, kept: f.logs[0]?.kept } })),
    ...peopleDue.map((r) => ({ key: r.id, href: "/road#people", kind: "My people", text: `Check in with ${r.name}`, side: daysBetween(new Date(), r.nextCheckIn!) < 0 ? "Overdue" : "Today" })),
    ...(!kickoffStep && d.cycle && !journey.lookedBack ? [{ key: "week", href: "/reflect", kind: "My week", text: "Look back on the week, then plan the next one", side: "This week" }] : []),
  ];
  const mapNodes = systemMapNodes(d.commitments.filter((c) => c.active), d.relationships, "/road");
  // Every opportunity in progress has an answer for today.
  const doneToday = inProgress.length > 0 && inProgress.every((f) => f.status);
  const moodTone = { start: "text-ink-mute", ready: "text-ink-mute", decide: "text-ink-soft" }[head.mood];
  const overdue = d.relationships.filter((r) => r.nextCheckIn && daysBetween(new Date(), r.nextCheckIn) < 0).length;

  // Chapter pages: the day written out the way the book writes its chapters.
  const dayTitle = kickoffStep ? head.title : solo && soloPos ? `Day ${numberWord(soloPos.day)}` : inProgress.length > 1 ? "Today" : head.title;
  const focusName = solo ? focusTitle(solo) : "";
  const weekLine = solo && soloPos ? `Week ${numberWord(soloPos.week).toLowerCase()}: ${cycleWeeks(solo.template, pack).weeks[soloPos.week - 1]?.phase.toLowerCase() ?? ""}${solo.seasonMonth ? `, month ${solo.seasonMonth} of 3` : ""}` : "";

  const checkInForm = (
    <CheckInForm chapter existing={d.todayCheckIn} hasCoach={d.coaches.length > 0} identityLevel={d.identity?.level} focuses={inProgress}
      lines={inProgress.length > 1 ? Object.fromEntries(inProgress.map((f) => {
        const c = d.focuses.find((x) => x.id === f.id)!;
        return [f.id, <CenterLine key={f.id} compact start={c.startDate} day={f.day} cycleId={f.id} rows={d.checkIns} justSaved={!!checked} label={focusTitle(c)} />];
      })) : undefined} />
  );
  // Chapter by chapter: offered once the first 30 days are behind them, then this week's chapter. Needs the book installed.
  const bookCh = u.edition === "RENEWAL" ? [] : bookChapters(pack.chapters);
  const chapterPath = bookCh.length && !kickoffStep ? await db.chapterPath.findUnique({ where: { userId: u.id } }) : null;
  const chapterOffer = !!(bookCh.length && !kickoffStep && !chapterPath && chaptersDue(await db.developmentCycle.findMany({ where: { userId: u.id }, select: { startDate: true, status: true } })));
  const chapterNow = chapterPath && chapterPath.status === "ACTIVE" ? chapterState(chapterPath) : null;
  const inCycle = !!(d.cycle && week && pos);
  // The tile under the top area always has something in it: the setup steps, the check-in, day 30, or a way back in.
  const hasMain = !!kickoff || !inCycle || inProgress.length > 0 || finishedFocuses.length > 0;

  return (
    <div>
      {setup === "done" && <p role="status" className="notice mb-4">Your development opportunity is set up. Your plan is on its way to the person who checks on you.</p>}
      {/* Mid-cycle and not set up yet: an invitation. During the kickoff the page below says it instead. */}
      {!kickoff && notSetUp && !cyclePosition(notSetUp.startDate).finished && (
        <Link href={`/cycle/setup?step=${setupStep(notSetUp)}`} className="card mb-4 flex items-center gap-4 transition hover:text-link">
          <span className="flex-1">
            <span className="block font-book text-[19px] text-heading">Finish setting up {d.focuses.length > 1 ? `"${focusTitle(notSetUp)}"` : "your development opportunity"}</span>
            <span className="block text-sm text-ink-soft">A few short questions, your plan, then share it with one person.</span>
          </span>
          <Icon name="arrow" className="h-4 w-4 shrink-0 text-ink-mute" />
        </Link>
      )}

      {/* The day. A dark top area with the gauges faint behind it: the day, the opportunity and the 30 days. The day's one job sits in the tile that overlaps it. */}
      <section aria-label="Today">
        <div className={`relative -mx-4 overflow-hidden rounded-b-[32px] bg-navy-deep px-5 pt-6 text-white sm:mx-0 sm:rounded-[32px] sm:px-8 sm:pt-8 ${hasMain ? "pb-16" : "pb-8"}`}>
          <div aria-hidden className="absolute inset-0 bg-cover opacity-25" style={{ backgroundImage: "url(/chapters/dashboard-dark.jpg)", backgroundPosition: "center 20%" }} />
          <div aria-hidden className="absolute inset-0 bg-gradient-to-b from-navy-deep/40 via-navy-deep/80 to-navy-deep" />
          <div className="relative">
            <p className="text-[13px] text-white/70">{fmt(new Date(), { weekday: "short", month: "short", day: "numeric" })}</p>
            <p className="mt-1 font-book text-[42px] leading-none sm:text-[50px]">{dayTitle}</p>
            {kickoff ? (
              <p className="mt-3 font-book italic text-[18px] text-white/75">{head.line}</p>
            ) : solo && soloPos ? (
              <>
                <Link href={`/cycle?id=${solo.id}`} className="mt-4 block max-w-xl font-book text-[21px] leading-[1.22] decoration-white/50 underline-offset-4 hover:underline">{focusName}</Link>
                <p className="mt-1.5 max-w-xl font-book italic text-[16px] leading-snug text-white/70">{solo.title && solo.plan ? solo.plan : weekLine}</p>
                <div className="mt-5"><CenterLine onDark start={solo.startDate} day={soloPos.day} cycleId={solo.id} rows={d.checkIns} justSaved={!!checked} label="My 30 days" /></div>
                {solo.title && solo.plan && <p className="mt-2 text-[13px] text-white/60">{weekLine}</p>}
              </>
            ) : (
              <p className="mt-3 font-book italic text-[18px] text-white/75">{head.line}</p>
            )}
          </div>
        </div>

        {hasMain && (
          <div className="card relative -mt-10">
            {kickoff ? (
              <>
                <ol className="divide-y divide-line/60">
                  {JOURNEY_STEPS.map((s, i) => (
                    <li key={s.key} className={`flex items-baseline gap-4 py-3 first:pt-0 ${journey.done[s.key] ? "text-ink-mute" : s.key === kickoff.key ? "text-heading" : "text-ink-soft"}`}>
                      <span className="w-5 shrink-0 font-book text-[17px]">{journey.done[s.key] ? <Icon name="check" className="h-4 w-4" /> : i + 1}</span>
                      <span className={`font-book text-[20px] ${s.key === kickoff.key ? "border-b-2 border-lane" : ""}`}>{s.label}</span>
                      {journey.done[s.key] && <span className="sr-only"> (done)</span>}
                    </li>
                  ))}
                </ol>
                <Link href={`/start?step=${kickoffStep}`} className="mt-4 btn-primary w-full">Next: {kickoff.next}</Link>
              </>
            ) : inCycle ? (
              <>
                {/* Checked in: say so, say what's next, and keep the form one tap away. Otherwise the form is the tile's one job. */}
                {inProgress.length > 0 && doneToday && (
                  <>
                    <div role="status">
                      <p className="font-book text-[21px] leading-tight text-heading">Checked in for today.</p>
                      <p className="mt-1 text-[15px] text-ink-soft">{agenda.length ? "The rest of your day is below: your routines and your people." : "Your system is below. Is there someone to reach out to today?"}</p>
                    </div>
                    <details className="mt-3" id="today-checkin">
                      <summary className="cursor-pointer text-sm font-bold text-link">Change today&apos;s check-in</summary>
                      <div className="mt-4">{checkInForm}</div>
                    </details>
                  </>
                )}
                {inProgress.length > 0 && !doneToday && checkInForm}
                {finishedFocuses.map((f, i) => (
                  <Link key={f.id} href={`/cycle?id=${f.id}`} className={`btn-primary w-full ${i > 0 || inProgress.length > 0 ? "mt-4" : ""}`}>Open day 30{d.focuses.length > 1 ? `: ${focusTitle(f)}` : ""}</Link>
                ))}
              </>
            ) : (
              <Link href="/start" className="btn-primary w-full">Pick up where I left off</Link>
            )}
          </div>
        )}
      </section>

      {!kickoffStep && agenda.length > 0 && (
        <section className="mt-8" aria-label="Also today">
          <h2 className="px-1 font-book text-[22px] leading-tight text-heading">Also today</h2>
          <ul className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {agenda.map((x) => <TodayTile {...x} key={x.key} />)}
          </ul>
        </section>
      )}

      {chapterOffer && (
        <section className="mt-8" aria-label={CHAPTER_WORDS.name}>
          <p className="px-1 font-book text-[22px] leading-tight text-heading">{CHAPTER_WORDS.name}</p>
          <div className="card mt-2.5">
            <p className="font-book text-[20px] leading-snug text-heading">{CHAPTER_WORDS.offerTitle}</p>
            <p className="mt-1.5 text-[15px] text-ink-soft">{CHAPTER_WORDS.offerLine}</p>
            <div className="mt-4 flex flex-wrap items-center gap-4">
              <form action={startChapters}><Submit>{nextMonday() === ymd() ? CHAPTER_WORDS.startToday : CHAPTER_WORDS.startMonday}</Submit></form>
              <form action={unlockChapters}><button className="btn-quiet">{CHAPTER_WORDS.unlock}</button></form>
              <form action={laterChapters}><input type="hidden" name="back" value="/dashboard" /><button className="text-[15px] btn-link">{CHAPTER_WORDS.later}</button></form>
              {bookFor(u.edition).url && <a href={bookFor(u.edition).url} target="_blank" rel="noopener noreferrer" className="text-[15px] btn-link">{CHAPTER_WORDS.getBook}</a>}
            </div>
          </div>
        </section>
      )}

      {chapterNow && (chapterNow.current || chapterNow.nextOpensOn) && (
        <section className="mt-8" aria-label={CHAPTER_WORDS.name}>
          <p className="flex items-baseline justify-between px-1"><span className="font-book text-[22px] leading-tight text-heading">{CHAPTER_WORDS.name}</span><Link href="/chapters" className="text-sm btn-link">Open</Link></p>
          <Link href={chapterNow.current ? `/chapters#chapter-${chapterNow.current}` : "/chapters"} className="card group mt-2.5 block">
            {chapterNow.current ? (
              <>
                <p className="text-[13px] text-ink-mute">{CHAPTER_WORDS.week(chapterNow.current)}</p>
                <p className="font-book text-[20px] leading-snug text-heading group-hover:text-link">{bookCh[chapterNow.current - 1].title}</p>
                <p className="mt-0.5 text-[15px] text-ink-soft">{CHAPTER_PLAN[chapterNow.current - 1].theme}. {CHAPTER_WORDS.waiting}</p>
              </>
            ) : (
              <p className="font-book text-[20px] leading-snug text-heading group-hover:text-link">{CHAPTER_WORDS.opensOn(chapterNow.next!, fmt(chapterNow.nextOpensOn!, { weekday: "long", month: "short", day: "numeric" }))}</p>
            )}
          </Link>
        </section>
      )}

      {coachItems.length > 0 && (
        <section className="mt-8" aria-label="From your coach">
          <p className="flex items-baseline justify-between px-1"><span className="font-book text-[22px] leading-tight text-heading">From your coach</span><Link href="/coaching" className="text-sm btn-link">Open</Link></p>
          <ul className="mt-2.5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {coachItems.map((x) => <TodayTile {...x} key={x.key} wide={x.key === "s"} />)}
          </ul>
        </section>
      )}

      {/* Who's behind the wheel: a quote from the client's own book. */}
      <section className="mt-8" aria-label="Who I am">
        <p className="flex items-baseline justify-between px-1"><span className="font-book text-[22px] leading-tight text-heading">{d.identity?.role ? `Who I am, as ${withArticle(d.identity.role)}` : "Who I am"}</span><Link href="/identity" className="text-sm btn-link">Open</Link></p>
        <Link href="/identity" className="card group mt-2.5 block">
          <blockquote className="border-l-[3px] border-lane pl-4 font-book text-[20px] sm:text-[22px] leading-[1.35] text-heading line-clamp-5 group-hover:text-link">{statement || "Write My statement."}</blockquote>
          {d.identity?.level === "REINVENT" && d.identity.personaName && <p className="mt-3 text-xs text-ink-mute">Performance identity: <span className="text-ink">{d.identity.personaName}</span></p>}
        </Link>
      </section>

      {thisWeekNeeds && (
        <section className="mt-8" aria-label="This week needs">
          <p className="px-1 font-book text-[22px] leading-tight text-heading">This week needs</p>
          <Link href="/reflect" className="card mt-2.5 block transition hover:text-link">
            <p className="font-book text-[19px] leading-snug text-heading">{thisWeekNeeds}</p>
            <p className="mt-1 text-[13px] text-ink-mute">From My week</p>
          </Link>
        </section>
      )}

      {/* My system on the front page: the person in the middle, with what they do and who is around them. Open seats show as dashed points. */}
      {!kickoffStep && (
        <section className="mt-8" aria-label="My system">
          <p className="flex items-baseline justify-between px-1"><span className="font-book text-[22px] leading-tight text-heading">My system</span><Link href="/road" className="text-sm btn-link">Open</Link></p>
          <div className="card mt-2.5 !px-3">
            <p className="px-2 font-book text-[20px] leading-snug text-heading">{mapNodes.length ? `${d.relationships.length} ${d.relationships.length === 1 ? "person" : "people"}, ${mapNodes.length - d.relationships.length} ${mapNodes.length - d.relationships.length === 1 ? "routine" : "routines"}` : "Build the support around you"}</p>
            <div className="mt-2"><SystemMap name={u.name} nodes={mapNodes} /></div>
            <p className="mt-2 px-2 text-[14px] text-ink-soft">Add as many as you need: more than one mentor, more than one group, several people you develop. Tap a dashed point to fill an open seat.</p>
          </div>
        </section>
      )}

      <FaithCheckIn chapter={/dashboard/i} />
    </div>
  );
}

/** One thing on today's agenda, as a tile: what kind of thing it is, what it says, and when. */
function TodayTile({ href, kind, text, side, wide = false, doneId, routine, fast }: { href: string; kind: string; text: string; side: string; wide?: boolean; doneId?: string; routine?: { id: string; did?: boolean }; fast?: { id: string; kept?: boolean } }) {
  if (fast) return <AnswerTile href={href} kind={kind} text={text} side={side} action={logFast} id={fast.id} field="kept" chosen={fast.kept} yes={STOPPING_COMMON.kept} no={STOPPING_COMMON.slipped} />;
  if (routine) return <AnswerTile href={href} kind={kind} text={text} side={side} action={logRoutine} id={routine.id} field="did" chosen={routine.did} yes={ROUTINE_ANSWERS.did} no={ROUTINE_ANSWERS.didnt} />;
  // What the client agreed with their coach: the card opens Coaching, and one button marks it done.
  if (doneId) return (
    <li>
      <div className="card flex h-full min-h-[148px] flex-col !p-4">
        <Link href={href} className="block transition hover:text-link">
          <span className="block text-[12px] font-bold text-gold">{kind}</span>
          <span className="mt-1.5 block font-book text-[18px] leading-[1.22] text-heading line-clamp-4">{text}</span>
        </Link>
        <form action={setCommitmentsDone} className="mt-auto flex items-center justify-between gap-2 pt-3">
          <input type="hidden" name="id" value={doneId} /><input type="hidden" name="done" value="1" />
          <span className="text-[13px] text-ink-mute">{side}</span>
          <Submit className="rounded-full bg-field px-3.5 py-1.5 text-[13px] font-bold text-heading transition hover:bg-navy hover:text-white">{AGREED_WORDS.done}</Submit>
        </form>
      </div>
    </li>
  );
  return (
    <li className={wide ? "col-span-2 sm:col-span-3" : ""}>
      <Link href={href} className={`card flex h-full flex-col !p-4 transition hover:text-link ${wide ? "" : "min-h-[148px]"}`}>
        <span className="block text-[12px] font-bold text-gold">{kind}</span>
        <span className="mt-1.5 block font-book text-[18px] leading-[1.22] text-heading line-clamp-4">{text}</span>
        {side && <span className={`mt-auto block pt-3 text-[13px] ${side === "Overdue" ? "font-bold text-alert" : "text-ink-mute"}`}>{side}</span>}
      </Link>
    </li>
  );
}

const WORDS = ["Zero", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
/** 10 becomes "Ten" and 23 "Twenty-Three", the way the book writes "Chapter Nine". */
function numberWord(n: number) {
  if (n <= 20) return WORDS[n] ?? String(n);
  if (n < 30) return `Twenty-${WORDS[n - 20]}`;
  return n === 30 ? "Thirty" : String(n);
}




/**
 * A tile with two answers for today, each one tap: a routine (Did it / Didn't) or something being stopped (Kept it / Slipped).
 * The chosen one fills in. Tapping it again takes the answer back. One small form per answer, so it travels as a plain field.
 */
function AnswerTile({ href, kind, text, side, action, id, field, chosen, yes, no }: { href: string; kind: string; text: string; side: string; action: (fd: FormData) => Promise<void>; id: string; field: string; chosen?: boolean; yes: string; no: string }) {
  const answer = (value: boolean, label: string) => {
    const on = chosen === value;
    return (
      <form action={action} className="flex-1">
        <input type="hidden" name="id" value={id} /><input type="hidden" name={field} value={on ? "" : value ? "1" : "0"} />
        <button type="submit" aria-pressed={on}
          className={`w-full rounded-full px-2 py-1.5 text-[13px] font-bold transition ${on ? "bg-navy text-white" : "bg-field text-ink-soft hover:text-heading"}`}>{label}</button>
      </form>
    );
  };
  return (
    <li>
      <div className="card flex h-full min-h-[148px] flex-col !p-4">
        <Link href={href} className="block transition hover:text-link">
          <span className="block text-[12px] font-bold text-gold">{kind}</span>
          <span className="mt-1.5 block font-book text-[18px] leading-[1.22] text-heading line-clamp-4">{text}</span>
          {side && <span className="mt-1.5 block text-[13px] text-ink-mute">{side}</span>}
        </Link>
        <div className="mt-auto flex gap-1.5 pt-3">
          {answer(true, yes)}
          {answer(false, no)}
        </div>
      </div>
    </li>
  );
}
