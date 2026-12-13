import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getContent } from "@/content";
import { PageHeader, Card } from "@/components/ui";
import { Submit } from "@/components/Submit";
import { CHAPTER_PLAN, CHAPTER_WORDS } from "@/content/chapters";
import { bookFor } from "@/content/book";
import { bookChapters, chapterState, nextMonday } from "@/lib/chapters";
import { fmt, ymd } from "@/lib/dates";
import { startChapters, stopChapters, saveChapterNote, unlockChapters } from "@/app/actions/chapters";
import { hasChapterAccess } from "@/lib/chapterAccess";

export const metadata = { title: CHAPTER_WORDS.name };

const when = (d: string) => (d === ymd() ? "today" : fmt(d, { weekday: "long", month: "long", day: "numeric" }));

export default async function ChaptersPage({ searchParams }: { searchParams: Promise<{ started?: string; looked?: string; pay?: string; unlocked?: string }> }) {
  const { started, looked, pay, unlocked } = await searchParams;
  const u = await requireUser("PARTICIPANT");
  const { pack } = await getContent();
  const chapters = u.edition === "RENEWAL" ? [] : bookChapters(pack.chapters);
  const path = await db.chapterPath.findUnique({ where: { userId: u.id } });
  const book = bookFor(u.edition);
  const paid = await hasChapterAccess(u.id);
  const payNote = pay === "cancelled" ? CHAPTER_WORDS.payCancelled : pay === "off" ? CHAPTER_WORDS.payOff : pay === "pending" ? CHAPTER_WORDS.payPending : unlocked && paid ? CHAPTER_WORDS.unlocked : "";
  const header = (
    <>
      <PageHeader eyebrow="The book" title={CHAPTER_WORDS.name}>{CHAPTER_WORDS.intro}</PageHeader>
      {payNote && <p role="status" className="notice mb-4">{payNote}</p>}
    </>
  );
  const unlockCard = !paid && (
    <Card className="mt-6">
      <p className="text-[15px] text-ink-soft">{CHAPTER_WORDS.unlockLine}</p>
      <form action={unlockChapters} className="mt-3"><Submit>{CHAPTER_WORDS.unlock}</Submit></form>
    </Card>
  );

  if (!chapters.length) return <>{header}<p className="notice">{CHAPTER_WORDS.missing}</p></>;

  const running = path && (path.status === "ACTIVE" || path.status === "DONE");
  if (!running) {
    const monday = nextMonday();
    return (
      <>
        {header}
        <Card>
          {path?.status === "STOPPED" && <p className="mb-3 text-[15px] text-ink-soft">{CHAPTER_WORDS.stopped}</p>}
          <p className="font-book text-[22px] leading-snug text-heading">{CHAPTER_WORDS.offerTitle}</p>
          <p className="mt-2 text-[15px] text-ink-soft">{CHAPTER_WORDS.offerLine}</p>
          <ol className="mt-4 space-y-1.5 text-[15px]">
            {CHAPTER_PLAN.map((c) => <li key={c.n}><span className="text-ink-mute">{c.n}.</span> {chapters[c.n - 1]?.title || c.title} <span className="text-ink-mute">· {c.theme}</span></li>)}
          </ol>
          <form action={startChapters} className="mt-5 flex flex-wrap items-center gap-4">
            <Submit>{path?.status === "STOPPED" ? CHAPTER_WORDS.restart : monday === ymd() ? CHAPTER_WORDS.startToday : CHAPTER_WORDS.startMonday}</Submit>
            {book.url && !paid && <a href={book.url} target="_blank" rel="noopener noreferrer" className="text-[15px] btn-link">{CHAPTER_WORDS.getBook}</a>}
          </form>
          {!paid && (
            <form action={unlockChapters} className="mt-4 border-t border-line pt-4">
              <p className="mb-3 text-[15px] text-ink-soft">{CHAPTER_WORDS.unlockLine}</p>
              <Submit>{CHAPTER_WORDS.unlock}</Submit>
            </form>
          )}
        </Card>
      </>
    );
  }

  const st = chapterState(path);
  return (
    <>
      {header}
      {started && st.nextOpensOn && <p role="status" className="notice mb-4">{CHAPTER_WORDS.opensOn(st.next!, when(st.nextOpensOn))}</p>}
      {looked && <p role="status" className="notice mb-4">Saved. {st.nextOpensOn ? CHAPTER_WORDS.opensOn(st.next!, when(st.nextOpensOn)) : ""}</p>}
      {path.cohortId && <p className="mb-4 text-[15px] text-ink-soft">{CHAPTER_WORDS.cohortStarted}</p>}
      {st.allDone ? (
        <p className="mb-5 font-book text-[22px] leading-snug text-heading">{CHAPTER_WORDS.allDone}</p>
      ) : st.current ? (
        <p className="mb-5 font-book text-[22px] leading-snug text-heading">{CHAPTER_WORDS.week(st.current)}: {chapters[st.current - 1].title}</p>
      ) : st.nextOpensOn ? (
        <p className="mb-5 font-book text-[22px] leading-snug text-heading">{CHAPTER_WORDS.opensOn(st.next!, when(st.nextOpensOn))}</p>
      ) : null}

      <div className="space-y-3">
        {CHAPTER_PLAN.map((plan) => {
          const c = chapters[plan.n - 1];
          const open = plan.n <= st.weeksOpen;
          const note = st.notes[String(plan.n)]?.note ?? "";
          const status = note ? CHAPTER_WORDS.done : st.current === plan.n ? CHAPTER_WORDS.thisWeek : CHAPTER_WORDS.notOpen;
          return (
            <details key={plan.n} id={`chapter-${plan.n}`} open={st.current === plan.n || Number(looked) === plan.n} className="card group">
              <summary className="flex cursor-pointer items-baseline gap-3">
                <span className="flex-1">
                  <span className="block font-book text-[19px] leading-snug text-heading">{plan.n}. {c.title || plan.title}</span>
                  <span className="block text-[14px] text-ink-mute">{plan.theme}</span>
                </span>
                <span className={`shrink-0 text-[13px] ${st.current === plan.n ? "text-link" : "text-ink-mute"}`}>{status}</span>
              </summary>
              {!open ? (
                <p className="mt-3 text-[15px] text-ink-soft">{CHAPTER_WORDS.opensOn(plan.n, when(ymd(new Date(new Date(`${path.startedOn}T12:00:00`).getTime() + 7 * (plan.n - 1) * 864e5))))}</p>
              ) : (
                <div className="mt-4 space-y-4 text-[15px] leading-relaxed">
                  {paid && !!c.opening?.length && (
                    <section>
                      <p className="section-label">{CHAPTER_WORDS.opening}</p>
                      <div className="mt-1.5 space-y-2">{c.opening.map((p) => <p key={p}>{p}</p>)}</div>
                    </section>
                  )}
                  {paid && c.lessonText?.map((l) => (
                    <section key={l.title}>
                      <h3 className="font-book text-[18px] leading-snug text-heading">{l.title}</h3>
                      <div className="mt-1.5 space-y-2">{l.paragraphs.map((p) => <p key={p}>{p}</p>)}</div>
                    </section>
                  ))}
                  {paid && c.refuel.length > 0 && (
                    <section>
                      <p className="section-label">{CHAPTER_WORDS.refuel}</p>
                      <div className="mt-1.5 space-y-2">{c.refuel.map((p) => <p key={p}>{p}</p>)}</div>
                    </section>
                  )}
                  {c.reflect.length > 0 && (
                    <section>
                      <p className="section-label">{CHAPTER_WORDS.reflect}</p>
                      <ul className="mt-1.5 space-y-1.5">{c.reflect.map((q) => <li key={q} className="flex gap-2.5"><span aria-hidden className="mt-[0.65em] h-1.5 w-1.5 shrink-0 rounded-full bg-lane" />{q}</li>)}</ul>
                    </section>
                  )}
                  {c.roadTest.length > 0 && (
                    <section>
                      <p className="section-label">{CHAPTER_WORDS.roadTest}</p>
                      <div className="mt-1.5 space-y-2">{c.roadTest.map((p) => <p key={p}>{p}</p>)}</div>
                    </section>
                  )}
                  {plan.home && <p className="text-[14px] text-ink-soft">{CHAPTER_WORDS.home}: <Link href={plan.home.href} className="btn-link">{plan.home.name}</Link></p>}
                  {path.status === "ACTIVE" ? (
                    <form action={saveChapterNote} className="space-y-2">
                      <input type="hidden" name="chapter" value={plan.n} />
                      <label className="block">
                        <span className="label">{CHAPTER_WORDS.lookBack}</span>
                        <span className="mb-1.5 block text-[13px] text-ink-mute">{CHAPTER_WORDS.lookBackHint}</span>
                        <textarea name="note" defaultValue={note} required className="textarea !min-h-[90px]" maxLength={4000} />
                      </label>
                      <Submit>{CHAPTER_WORDS.lookBackSave}</Submit>
                    </form>
                  ) : note ? (
                    <div><p className="section-label">{CHAPTER_WORDS.lookedBack}</p><p className="mt-1.5">{note}</p></div>
                  ) : null}
                </div>
              )}
            </details>
          );
        })}
      </div>

      {unlockCard}

      {path.status === "ACTIVE" && (
        <form action={stopChapters} className="mt-8">
          <button className="text-[14px] btn-link">{CHAPTER_WORDS.stop}</button>
        </form>
      )}
    </>
  );
}
