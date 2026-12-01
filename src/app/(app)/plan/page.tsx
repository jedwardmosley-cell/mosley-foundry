import Link from "next/link";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getContent } from "@/content";
import type { PillarKey } from "@/content/types";
import { NAMES, TERMS } from "@/content/names";
import { withArticle } from "@/content/whoIAm";
import { FORGE_LINES } from "@/content/forgeLines";
import { stepsFor, isPlan, aiPrompt } from "@/content/weekOne";
import { appUrl } from "@/lib/email";
import { editionOf } from "@/lib/edition";
import { CopyText } from "@/components/CopyText";
import { PageHeader, PillarMark } from "@/components/ui";
import { PrintButton } from "@/components/PrintButton";
import { activeFocuses, checkInsFor } from "@/lib/focusData";
import { focusTitle, setupStep } from "@/lib/focus";
import { cyclePosition } from "@/lib/cycle";
import { reportPartners, reportRules } from "@/lib/distanceReport";
import { readReport, writtenReport } from "@/lib/distance";
import { fmt } from "@/lib/dates";

export const metadata = { title: NAMES.plan.name };

/**
 * My plan: the whole app on one page, top to bottom. Who I am, where I am, what I'm working on for 30 days
 * and the plan for it, my system, and my progress. Every other screen fills in or works one part of this page.
 * Read-only: each part links to the screen where it is written. Prints cleanly.
 */
export default async function PlanPage() {
  const u = await requireUser("PARTICIPANT");
  const { pack } = await getContent();
  const [profile, identity, run, focuses, commitments, people, lookBacks] = await Promise.all([
    db.profile.findUnique({ where: { userId: u.id } }),
    db.identityProfile.findUnique({ where: { userId: u.id }, select: { role: true, becoming: true } }),
    db.distanceRun.findFirst({ where: { userId: u.id, completedAt: { not: null } }, orderBy: { completedAt: "desc" }, include: { rules: true, partners: true } }),
    activeFocuses(u.id),
    db.commitment.findMany({ where: { userId: u.id, active: true }, orderBy: { createdAt: "asc" }, select: { id: true, area: true, title: true, when: true } }),
    db.relationship.findMany({ where: { ownerId: u.id, active: true }, orderBy: { createdAt: "asc" }, select: { id: true, name: true, role: true } }),
    db.weeklyReflection.count({ where: { userId: u.id } }),
  ]);
  const nameOf = (k: string | null) => pack.pillars.find((p) => p.key === k)?.name ?? "";
  const statement = profile?.forgeStatement || identity?.becoming || "";
  const lines = FORGE_LINES.filter((l) => profile?.[l.field]);
  const report = run ? readReport(run.report) ?? writtenReport(await reportRules(run), reportPartners(run)) : null;
  const cycle = focuses[0] ?? null;
  const checkIns = cycle ? await checkInsFor(cycle) : [];
  const pos = cycle ? cyclePosition(cycle.startDate) : null;
  const partner = cycle?.partnerId ? people.find((p) => p.id === cycle.partnerId) : null;
  const daily = commitments.filter((c) => c.area === "ROUTINES");
  const weekly = commitments.filter((c) => c.area === "WEEKLY");
  const count = (s: string) => checkIns.filter((c) => c.status === s).length;
  const url = appUrl();
  // The prompt for their own AI tool: only once there is a statement and an opportunity to work from.
  const prompt = statement && cycle
    ? aiPrompt({
        app: editionOf(u.edition).name, url, role: identity?.role, statement, lines: lines.map((l) => profile?.[l.field] ?? "").filter(Boolean), title: focusTitle(cycle), plan: cycle.plan,
        ...(isPlan(cycle.kind) ? { day30: cycle.situation, action: cycle.newResponse, obstacle: cycle.gap, ifThen: cycle.ifThen } : { day30: "", action: "", obstacle: "", ifThen: "" }),
      })
    : "";

  return (
    <>
      <PageHeader title={NAMES.plan.name}>
        Everything on one page. Each part opens the screen where you write it.
      </PageHeader>
      <div className="mb-6 print:hidden"><PrintButton /></div>

      <ol className="space-y-4">
        <Part n={1} title={NAMES.seat.name} book={NAMES.seat.book} href="/identity" done={!!statement}>
          {statement ? (
            <>
              {identity?.role && <p className="text-sm text-ink-mute">As {withArticle(identity.role)}</p>}
              <p className="mt-1 font-serif text-[18px] leading-snug text-heading">{statement}</p>
              {lines.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {lines.map((l) => <li key={l.pillar} className="flex gap-2.5 text-[15px]"><PillarMark k={l.pillar} size="sm" /><span>{profile?.[l.field]}</span></li>)}
                </ul>
              )}
            </>
          ) : <Todo>Name your seat, write your five FORGE statements and claim My statement.</Todo>}
        </Part>

        <Part n={2} title={NAMES.rules.name} book={NAMES.rules.book} href={run ? `/assessment/check/${run.id}/done` : "/assessment"} done={!!run}>
          {report ? (
            <>
              <p className="text-sm text-ink-mute">As of {fmt(run!.completedAt!, { month: "long", day: "numeric" })}</p>
              {report.closest && <p className="mt-1 text-[15px]"><span className="font-medium text-heading">Closest to the future you:</span> {report.closest}</p>}
              {report.widest_gap && <p className="mt-1.5 text-[15px]"><span className="font-medium text-heading">Widest gap:</span> {report.widest_gap}</p>}
            </>
          ) : <Todo>See where you are today on the five rules. About ten minutes.</Todo>}
        </Part>

        <Part n={3} title={NAMES.windshield.name} book={NAMES.windshield.book} href={!cycle ? "/cycle/new" : cycle.setupDoneAt ? `/cycle?id=${cycle.id}` : `/cycle/setup?step=${setupStep(cycle)}`} done={!!cycle?.setupDoneAt}>
          {cycle ? (
            <>
              <p className="flex items-start gap-2.5 text-[17px] font-medium leading-snug text-heading"><PillarMark k={cycle.pillar as PillarKey} size="sm" />{focusTitle(cycle)}</p>
              <p className="mt-1 text-sm text-ink-mute">{pos!.finished ? "Day 30" : `Day ${pos!.day} of 30`}{cycle.pillar ? `, serves ${nameOf(cycle.pillar)}` : ""}</p>
              {cycle.plan && <p className="mt-3 font-serif text-[17px] leading-snug text-heading">{cycle.plan}</p>}
              <dl className="mt-3 space-y-2">
                {stepsFor(cycle.kind).filter((s) => cycle[s.field]).map((s) => (
                  <div key={s.field}><dt className="text-xs text-ink-mute">{s.label}</dt><dd className="text-[15px]">{cycle[s.field]}</dd></div>
                ))}
                <div><dt className="text-xs text-ink-mute">Who knows my plan</dt><dd className="text-[15px]">{partner?.name ?? "Nobody yet"}</dd></div>
              </dl>
              {!cycle.setupDoneAt && <p className="mt-3 text-[15px] text-link">Finish the plan and share it with one person</p>}
            </>
          ) : <Todo>Choose the one thing you&apos;ll work on for the next 30 days to live out My statement.</Todo>}
        </Part>

        <Part n={4} title={NAMES.controls.name} book={NAMES.controls.book} href="/road" done={daily.length > 0 && weekly.length > 0 && people.length > 0}>
          {commitments.length || people.length ? (
            <dl className="space-y-2">
              <div><dt className="text-xs text-ink-mute">Daily routine</dt><dd className="text-[15px]">{daily.map((c) => [c.title, c.when].filter(Boolean).join(", ")).join("; ") || "Not set yet"}</dd></div>
              <div><dt className="text-xs text-ink-mute">Weekly planning time</dt><dd className="text-[15px]">{weekly.map((c) => [c.title, c.when].filter(Boolean).join(", ")).join("; ") || "Not set yet"}</dd></div>
              <div><dt className="text-xs text-ink-mute">My council</dt><dd className="text-[15px]">{people.map((p) => p.name).join(", ") || "Nobody yet"}</dd></div>
            </dl>
          ) : <Todo>Set a daily routine, a weekly planning time and the people who check on you.</Todo>}
        </Part>

        <Part n={5} title="My progress" book="" href={cycle?.setupDoneAt ? `/cycle?id=${cycle.id}` : "/dashboard"} done={checkIns.length > 0}>
          {cycle && checkIns.length ? (
            <>
              <p className="text-[15px]">{checkIns.length} check-in{checkIns.length === 1 ? "" : "s"} in these 30 days: {count("DONE")} done, {count("PARTIAL")} partial, {count("NOT_YET")} not yet.</p>
              <p className="mt-1 text-[15px]">{lookBacks ? `${lookBacks} weekly look back${lookBacks === 1 ? "" : "s"} saved.` : "No weekly look back saved yet."} <Link href="/reflect" className="btn-link print:hidden">Open {NAMES.mirrors.name}</Link></p>
            </>
          ) : <Todo>Your daily check-ins and weekly look backs show here once your {TERMS.opportunity} is set up.</Todo>}
        </Part>
      </ol>

      {prompt && (
        <section className="mt-4 card !p-5 sm:!p-6 break-inside-avoid">
          <h2 className="font-book text-[21px] leading-tight text-heading">Take it to your AI</h2>
          <p className="mt-2 text-[15px] text-ink-soft">Use ChatGPT, Claude, Gemini or another AI tool? Paste this in, and it will keep you on your plan and send you back here to check in. It shares your statement and your plan with that tool, so only use one you trust. It leaves out other people&apos;s names.</p>
          <div className="mt-3 print:hidden"><CopyText text={prompt} label="Copy for my AI" /></div>
          <details className="mt-3 print:hidden">
            <summary className="cursor-pointer text-sm text-link">Read it first</summary>
            <p className="mt-2 whitespace-pre-wrap rounded-2xl bg-ink/[0.04] px-4 py-3 text-[14px] leading-relaxed">{prompt}</p>
          </details>
          <p className="mt-3 hidden whitespace-pre-wrap text-[12px] leading-relaxed print:block">{prompt}</p>
        </section>
      )}
    </>
  );
}

function Part({ n, title, book, href, done, children }: { n: number; title: string; book: string; href: string; done: boolean; children: ReactNode }) {
  return (
    <li className="card !p-5 sm:!p-6 break-inside-avoid">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="font-book text-[21px] leading-tight text-heading"><span className="text-ink-mute">{n}.</span> {title}</h2>
        <Link href={href} className="shrink-0 text-sm btn-link print:hidden">{done ? "Open" : "Start"}</Link>
      </div>
      {book && <p className="text-xs italic text-ink-mute">{book}</p>}
      <div className="mt-3">{children}</div>
    </li>
  );
}

function Todo({ children }: { children: ReactNode }) {
  return <p className="text-[15px] text-ink-soft">Not started. {children}</p>;
}
