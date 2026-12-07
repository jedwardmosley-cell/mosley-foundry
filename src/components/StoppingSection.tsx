import { db } from "@/lib/db";
import { fmt } from "@/lib/dates";
import { todayIn } from "@/lib/zone";
import { zoneOf } from "@/lib/userZone";
import { isFinished } from "@/lib/fastRecord";
import { addFast, endFast, deleteFast } from "@/app/actions/participant";
import { stoppingWords, STOPPING_COMMON as W, STOPPING_PICKS, STOPPING_STATUS } from "@/content/stopping";
import { Field } from "@/components/ui";
import { IconBadge } from "@/components/Icon";
import { Submit } from "@/components/Submit";
import { Picks } from "@/components/Picks";
import type { CurrentUser } from "@/lib/auth";

const day = (ymd: string) => fmt(new Date(`${ymd}T12:00:00`));

/**
 * The last row of My routines: what the client has decided to stop. Named for the edition ("stopping", or a fast in
 * The Road to Renewal). Private by default. The day's answer is given on Today, never here.
 */
export async function StoppingSection({ user, open = false }: { user: CurrentUser; open?: boolean }) {
  const words = stoppingWords(user.edition);
  const today = todayIn(await zoneOf(user)).date;
  const fasts = await db.fast.findMany({ where: { userId: user.id }, orderBy: { createdAt: "asc" } });
  const running = fasts.filter((f) => !isFinished(f, today));
  const finished = fasts.filter((f) => isFinished(f, today)).reverse();

  return (
    // One more row in My routines, drawn like the areas above it: folded, its name and how many are running.
    <section id="stopping" className="scroll-mt-24 px-5 py-4 sm:px-7" aria-label={words.name}>
      <details className="group" open={open}>
      <summary className="flex cursor-pointer list-none items-center gap-3">
        <IconBadge name="stop" />
        <h3 className="h3 flex-1 leading-snug">{words.name}</h3>
        <span className="shrink-0 text-[14px] text-ink-mute">{running.length || W.none}</span>
        <span aria-hidden className="h-2.5 w-2.5 shrink-0 rotate-45 border-b-[1.6px] border-r-[1.6px] border-ink-mute transition group-open:-rotate-[135deg]" />
      </summary>
      <div className="mt-3">
        {running.length > 0 && (
          <ul className="divide-y divide-line/60">
            {running.map((f) => (
              <li key={f.id} className="flex items-start justify-between gap-3 py-3 first:pt-0">
                <div className="min-w-0">
                  <p className="text-[15px]">{f.title}</p>
                  <p className="text-sm text-ink-mute">{W.started} {day(f.startsOn)}{f.endsOn ? `. ${W.endsOn} ${day(f.endsOn)}` : `. ${W.forGood}`}</p>
                </div>
                <form action={endFast}><input type="hidden" name="id" value={f.id} /><Submit className="shrink-0 text-[13px] text-ink-mute hover:text-heading">{W.end}</Submit></form>
              </li>
            ))}
          </ul>
        )}
        <details className={running.length ? "mt-3 border-t border-line/60 pt-3" : "mt-3"} >
          <summary className="cursor-pointer text-sm text-link">{words.addOpen}</summary>
          <p className="mt-2 text-sm text-ink-soft">{words.plain}</p>
          <form action={addFast} className="mt-3 space-y-3">
            <Field label={words.what}><input name="title" required maxLength={200} className="input" /></Field>
            <Picks list={{ status: STOPPING_STATUS, options: STOPPING_PICKS }} target="title" />
            <Field label={W.until} hint={W.untilHint}><input type="date" name="endsOn" min={today} className="input max-w-[14rem]" /></Field>
            <Submit className="btn-quiet">{words.add}</Submit>
          </form>
        </details>
        <p className="mt-3 text-xs text-ink-mute">{W.privateNote}</p>
      </div>
      {finished.length > 0 && (
        <details className="mt-3 px-1">
          <summary className="cursor-pointer text-sm text-ink-soft">{W.finished} <span className="text-ink-mute">({finished.length})</span></summary>
          <ul className="mt-2 divide-y divide-line/60">
            {finished.map((f) => (
              <li key={f.id} className="flex items-start justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="text-[15px] text-heading">{f.title}</p>
                  <p className="text-sm text-ink-mute">{day(f.startsOn)} to {day(f.endedOn || f.endsOn)}</p>
                </div>
                <form action={deleteFast}><input type="hidden" name="id" value={f.id} /><Submit className="shrink-0 text-[13px] text-ink-mute hover:text-alert">{W.remove}</Submit></form>
              </li>
            ))}
          </ul>
        </details>
      )}
      </details>
    </section>
  );
}
