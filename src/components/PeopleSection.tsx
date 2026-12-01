import Link from "next/link";
import { headers } from "next/headers";
import { db } from "@/lib/db";
import { getContent } from "@/content";
import { RELATIONSHIP_ROLES } from "@/content/program";
import { addRelationship, logRelationshipCheckIn, removeRelationship, createInvite } from "@/app/actions/participant";
import { fmt, daysBetween, ymd } from "@/lib/dates";
import { Field, Source } from "@/components/ui";
import { PEOPLE_KINDS } from "@/content/peopleKinds";
import { Submit } from "./Submit";
import { RelationshipFields } from "./RelationshipFields";

/**
 * My council, part of Discipline by Design: the five kinds and who's named, the check-ins for each person,
 * and adding someone. It sits in My system with the routines; /network opens it there.
 */
export async function PeopleSection({ userId, wantedRole }: { userId: string; wantedRole?: string }) {
  const { pack } = await getContent();
  const rels = await db.relationship.findMany({
    where: { ownerId: userId, active: true },
    orderBy: { nextCheckIn: "asc" },
    include: { checkIns: { orderBy: { occurredOn: "desc" }, take: 5 }, linkedUser: { select: { name: true } } },
  });
  const host = (await headers()).get("host");
  const today = new Date();
  const withState = rels.map((r) => ({ ...r, overdue: !!r.nextCheckIn && daysBetween(today, r.nextCheckIn) < 0 }));
  const kinds = PEOPLE_KINDS.map((k) => ({ ...k, named: rels.filter((r) => (k.roles as readonly string[]).includes(r.role)) }));

  return (
    <section id="people" className="scroll-mt-20" aria-label="My council">
      <div className="mb-4 flex items-end justify-between gap-3">
        <div>
          <h2 className="font-book text-[24px] leading-tight text-heading">My council</h2>
          <p className="mt-0.5 text-[12px] font-bold text-gold">The Center Council</p>
          <p className="mt-1 text-[15px] text-ink-soft">{rels.length === 0 ? (pack.nobodyNote ?? "A life built around growth needs people built around growth.") : "The people who keep you centered: who guides you, who walks with you and who you develop. Add as many as you need."}</p>
        </div>
      </div>

      <section aria-labelledby="corner" className="mb-8">
        <div className="mb-2 flex items-center justify-between gap-3">
          <h3 id="corner" className="h3">Who&apos;s in your corner</h3>
          <span className="chip">{rels.length} on your council</span>
        </div>
        <ul className="card !p-0 divide-y divide-line/60">
          {kinds.map((k) => (
            <li key={k.label} className="flex items-center justify-between gap-4 px-5 py-3 sm:px-7">
              <span className="min-w-0">
                <span className="block text-[13px] text-ink-mute">{k.label}</span>
                {k.named.length > 0
                  ? <span className="block text-[15px]">{k.named.map((x) => x.name).join(", ")}</span>
                  : <span className="block text-[15px] text-ink-mute/80">{k.line}</span>}
              </span>
              {k.named.length === 0 && <Link href={`/road?role=${k.add}#add`} className="btn-quiet !px-3.5 !py-1.5 text-sm shrink-0">+ Add</Link>}
            </li>
          ))}
        </ul>
      </section>

      {rels.length > 0 && <h3 className="h3 mb-1">Check-ins</h3>}
      {rels.length > 0 && <p className="mb-3 text-sm text-ink-soft">Tap a person to add a check-in or see past ones.</p>}
      <div className="space-y-3">
        {withState.map((r) => (
          // Each person is one line until opened, so a long list stays short on a phone.
          <details key={r.id} className="card group !py-4" data-person={r.name}>
            <summary className="flex cursor-pointer list-none items-baseline justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <h3 className="h3 min-w-0 flex-1">{r.name}<span className="muted font-normal">, {RELATIONSHIP_ROLES[r.role as keyof typeof RELATIONSHIP_ROLES]}</span></h3>
              <span className={`shrink-0 whitespace-nowrap text-sm ${r.overdue ? "text-alert" : "muted"}`}>{r.overdue ? "was due" : "next"} {fmt(r.nextCheckIn)} <span aria-hidden className="ml-1 inline-block transition group-open:rotate-90">›</span></span>
            </summary>
            <p className="mt-1 text-sm muted">Every {r.cadenceDays} days</p>
            {r.purpose && <p className="mt-1 text-[15px] text-ink-soft">{r.purpose}</p>}
            {r.checkIns.length > 0 && (
              <ul className="mt-3 space-y-2 text-sm">
                {r.checkIns.map((c) => (
                  <li key={c.id} className="rounded-lg bg-paper p-2.5">
                    <span className="font-medium">{fmt(c.occurredOn)}</span>, {c.happened ? "Met" : "Did not happen"}
                    {c.lessons && <span className="block text-ink-soft">Lesson: {c.lessons}</span>}
                    {c.agreedActions && <span className="block text-ink-soft">Agreed: {c.agreedActions}</span>}
                  </li>
                ))}
              </ul>
            )}
            <details className="mt-3">
              <summary className="cursor-pointer text-sm text-link">Add a people check-in</summary>
              <form action={logRelationshipCheckIn} className="mt-3 grid gap-3 sm:grid-cols-2">
                <input type="hidden" name="id" value={r.id} />
                <Field label="Date"><input type="date" name="occurredOn" defaultValue={ymd()} className="input" /></Field>
                <label className="flex items-center gap-2 text-sm sm:mt-7"><input type="checkbox" name="happened" defaultChecked className="h-4 w-4 accent-navy" /> It happened</label>
                <details className="sm:col-span-2">
                  <summary className="cursor-pointer text-sm text-link">Lesson and agreed actions <span className="text-ink-mute">(optional)</span></summary>
                  <div className="mt-2 grid gap-3 sm:grid-cols-2">
                    <Field label="Lesson"><input name="lessons" className="input" maxLength={4000} /></Field>
                    <Field label="Agreed actions"><input name="agreedActions" className="input" maxLength={4000} /></Field>
                  </div>
                </details>
                <div className="sm:col-span-2"><Submit className="btn-quiet">Save people check-in</Submit></div>
              </form>
            </details>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
              {r.inviteStatus === "ACCEPTED" ? (
                <span className="chip !text-link">Connected{r.linkedUser ? ` as ${r.linkedUser.name}` : ""}</span>
              ) : r.inviteStatus === "PENDING" && r.inviteToken ? (
                <span className="text-ink-soft break-all">Invite link: <code className="text-xs">{`${host?.includes("localhost") ? "http" : "https"}://${host}/invite/${r.inviteToken}`}</code></span>
              ) : (
                <form action={createInvite}><input type="hidden" name="id" value={r.id} /><button className="btn-link">Create invitation link</button></form>
              )}
              <form action={removeRelationship}><input type="hidden" name="id" value={r.id} /><button className="text-ink-mute hover:text-alert">Remove</button></form>
            </div>
          </details>
        ))}
      </div>

      <div id="add" className="scroll-mt-20" />
      <details className="card mt-6" open={rels.length === 0 || !!wantedRole}>
        <summary className="cursor-pointer h3 text-link">Add a person or group</summary>
        <form action={addRelationship} className="mt-4 grid gap-4 sm:grid-cols-2">
          <Field label="Name"><input name="name" required maxLength={120} className="input" /></Field>
          <RelationshipFields initialRole={wantedRole && wantedRole in RELATIONSHIP_ROLES ? wantedRole : undefined} />
          <details className="sm:col-span-2">
            <summary className="cursor-pointer text-sm text-link">Next check-in date <span className="text-ink-mute">(optional, defaults from the schedule)</span></summary>
            <div className="mt-2 max-w-xs"><Field label="Next check-in"><input type="date" name="nextCheckIn" className="input" /></Field></div>
          </details>
          <details className="sm:col-span-2"><summary className="cursor-pointer text-sm text-link">Email <span className="text-ink-mute">(optional, only for invitation links)</span></summary><div className="mt-2"><input type="email" name="email" aria-label="Email" className="input" /></div></details>
          <div className="sm:col-span-2"><Submit>Add</Submit></div>
        </form>
        <p className="mt-4 text-xs text-ink-mute">Invited people can see that you named them. They never see your assessments, reflections, journal or plan.</p>
        {pack.namePeople.length > 0 && <Source>Both Hands on the Wheel</Source>}
      </details>
    </section>
  );
}
