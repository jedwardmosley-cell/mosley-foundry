import { requireUser } from "@/lib/auth";
import { fromMyCoaches } from "@/lib/access";
import { db } from "@/lib/db";
import { respondExercise, saveSessionPrep, setCommitmentsDone } from "@/app/actions/participant";
import { AGREED_WORDS } from "@/content/agreed";
import { fmt } from "@/lib/dates";
import { fmtIn } from "@/lib/zone";
import { zoneOf } from "@/lib/userZone";
import { PageHeader, Card, Field } from "@/components/ui";
import { Submit } from "@/components/Submit";

export const metadata = { title: "Coaching" };

export default async function CoachingPage() {
  const u = await requireUser("PARTICIPANT");
  const zone = await zoneOf(u); // the client sees session times in their own time
  const [sessions, exercises] = await Promise.all([
    db.coachingSession.findMany({ where: fromMyCoaches(u.id), orderBy: { scheduledAt: "desc" }, include: { coach: { select: { name: true } } } }),
    db.assignedExercise.findMany({ where: fromMyCoaches(u.id), orderBy: { createdAt: "desc" }, include: { coach: { select: { name: true } } } }),
  ]);
  // What's ahead comes first: the next sessions and the open exercises. What's done folds away underneath.
  const now = new Date();
  const ahead = sessions.filter((x) => x.scheduledAt >= now).reverse();
  const before = sessions.filter((x) => x.scheduledAt < now);
  const open = exercises.filter((x) => x.status !== "DONE");
  const done = exercises.filter((x) => x.status === "DONE");
  const when = (d: Date) => fmtIn(d, zone, { weekday: "long", month: "long", day: "numeric", hour: "numeric", minute: "2-digit" });
  return (
    <>
      <PageHeader eyebrow="With your coach" title="Coaching">Your responses stay private unless you choose to share them.</PageHeader>

      <h2 className="h3 mb-3">Coming up</h2>
      {ahead.length === 0 && <p className="mb-2 text-[15px] text-ink-soft">No session scheduled.</p>}
      <div className="space-y-4">
        {ahead.map((s) => (
          <Card key={s.id}>
            <p className="font-book text-[19px] leading-snug text-heading">{when(s.scheduledAt)}, {s.coach.name}</p>
            {s.agenda && <p className="mt-1.5 text-[15px]"><span className="text-ink-mute">Agenda: </span>{s.agenda}</p>}
            <form action={saveSessionPrep} className="mt-3 space-y-3">
              <input type="hidden" name="id" value={s.id} />
              <Field label="My prep note" hint="Your coach can read this once you save it."><textarea name="participantPrep" defaultValue={s.participantPrep} rows={3} className="textarea !min-h-[84px]" maxLength={4000} /></Field>
              <Submit className="btn-primary">Save prep</Submit>
            </form>
          </Card>
        ))}
      </div>

      <h2 className="h3 mt-8 mb-3">Exercises</h2>
      {open.length === 0 && <p className="mb-2 text-[15px] text-ink-soft">{exercises.length ? "All done." : "Nothing assigned yet."}</p>}
      <div className="space-y-4">{open.map((x) => <Exercise key={x.id} x={x} />)}</div>
      {done.length > 0 && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm text-link">Done ({done.length})</summary>
          <div className="mt-3 space-y-4">{done.map((x) => <Exercise key={x.id} x={x} />)}</div>
        </details>
      )}

      {before.length > 0 && (
        <details className="mt-8 border-t border-line/70 pt-5">
          <summary className="cursor-pointer font-book text-[18px] text-heading">Earlier sessions <span className="text-[15px] text-ink-mute">({before.length})</span></summary>
          <ul className="mt-3 divide-y divide-line/60">
            {before.map((s) => (
              <li key={s.id} className="py-3 text-[15px]">
                <p className="font-medium text-heading">{when(s.scheduledAt)}, {s.coach.name}</p>
                {s.agenda && <p className="mt-1"><span className="text-ink-mute">Agenda: </span>{s.agenda}</p>}
                {s.commitments && <p className="mt-1"><span className="text-ink-mute">Agreed commitments: </span>{s.commitments}</p>}
                {s.commitments && (
                  <form action={setCommitmentsDone} className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <input type="hidden" name="id" value={s.id} /><input type="hidden" name="done" value={s.commitmentsDoneAt ? "0" : "1"} />
                    {s.commitmentsDoneAt && <span className="text-ink-mute">{AGREED_WORDS.doneOn} {fmt(s.commitmentsDoneAt)}</span>}
                    <Submit className="btn-link">{s.commitmentsDoneAt ? AGREED_WORDS.undo : AGREED_WORDS.done}</Submit>
                  </form>
                )}
                {s.participantPrep && <p className="mt-1"><span className="text-ink-mute">My prep: </span>{s.participantPrep}</p>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  );
}

type Ex = { id: string; title: string; instructions: string | null; dueOn: Date | null; response: string; status: string; responseShared: boolean; coach: { name: string } };

/** One assigned exercise, with the response and how it went. */
function Exercise({ x }: { x: Ex }) {
  return (
    <Card>
      <p className="text-xs text-ink-mute">From {x.coach.name}{x.dueOn ? `, due ${fmt(x.dueOn)}` : ""}</p>
      <h3 className="h3 mt-1">{x.title}</h3>
      {x.instructions && <p className="mt-2 text-[15px] whitespace-pre-wrap">{x.instructions}</p>}
      <form action={respondExercise} className="mt-3 space-y-3">
        <input type="hidden" name="id" value={x.id} />
        <Field label="My response"><textarea name="response" defaultValue={x.response} rows={3} className="textarea !min-h-[84px]" maxLength={6000} /></Field>
        <div className="flex flex-wrap gap-4 items-center">
          {[["DONE", "Done"], ["PARTIAL", "Partial"], ["NOT_YET", "Not yet"]].map(([v, l]) => (
            <label key={v} className="flex items-center gap-1.5 text-sm"><input type="radio" name="status" value={v} required defaultChecked={x.status === v} className="accent-navy" />{l}</label>
          ))}
          <label className="flex items-center gap-1.5 text-sm"><input type="checkbox" name="responseShared" defaultChecked={x.responseShared} className="accent-navy" /> Share my response with my coach</label>
        </div>
        <Submit className="btn-primary">Save</Submit>
      </form>
    </Card>
  );
}
