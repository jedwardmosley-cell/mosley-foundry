import { RENEWAL_OPEN } from "@/lib/edition";
import { requireUser } from "@/lib/auth";
import { BookSwitch } from "@/components/BookChoice";
import { db } from "@/lib/db";
import { saveSettings, setCalendarLink } from "@/app/actions/participant";
import { appUrl, emailAvailable } from "@/lib/email";
import { WEEKLY_SLOTS } from "@/lib/reminders";
import { TimezoneField } from "@/components/Timezone";
import { CopyLink } from "@/components/CopyLink";
import { deleteAllConversations } from "@/app/actions/ai";
import { PageHeader, Card, Field } from "@/components/ui";
import { Submit } from "@/components/Submit";
import { StartOverForm } from "@/components/StartOverForm";
import { OpenOnHash } from "@/components/OpenOnHash";
import { DeleteAccountForm } from "@/components/DeleteAccountForm";
import Link from "next/link";
import { LEGAL_LINKS } from "@/content/legal";
import { accessOf } from "@/lib/membershipServer";

export const metadata = { title: "Settings" };
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function SettingsPage({ searchParams }: { searchParams: Promise<{ book?: string }> }) {
  const u = await requireUser("PARTICIPANT");
  const sp = await searchParams;
  const p = await db.profile.findUniqueOrThrow({ where: { userId: u.id } });
  const days = new Set(p.reminderDays.split(",").filter(Boolean));
  const feed = p.calendarToken ? `${appUrl()}/calendar/${p.calendarToken}.ics` : null;
  const time12 = (t: string) => { const [h, m] = t.split(":").map(Number); return `${((h + 11) % 12) + 1}:${String(m).padStart(2, "0")} ${h < 12 ? "AM" : "PM"}`; };
  const dayLabel = ({ "1,2,3,4,5": "weekdays", "0,1,2,3,4,5,6": "every day", "1,3,5": "Mon, Wed, Fri", "0": "Sundays" } as Record<string, string>)[[...days].sort().join(",")] ?? [...days].map((d) => DAYS[Number(d)]).join(", ");
  const by = ({ EMAIL: "by email", CALENDAR: "as a calendar alert", BOTH: "by email and calendar" } as Record<string, string>)[p.reminderBy] ?? "";
  const access = await accessOf(u);
  const memberNow = ({ TRIAL: "Free 30 days", MEMBER: "Member", SPONSORED: "Covered by your coach or program", LOCKED: "Free 30 days are over", OPEN: "" } as const)[access.state];
  const summary = {
    reminder: p.remindersOn ? `On, ${time12(p.reminderTime)}, ${dayLabel}, ${by}` : "Off",
    weekly: p.weeklyOn ? `On, ${WEEKLY_SLOTS[p.weeklySlot as keyof typeof WEEKLY_SLOTS]?.label ?? ""}` : "Off",
    ai: p.aiEnabled ? `On, conversations kept ${p.aiRetentionDays} days` : "Off",
    calendar: feed ? "On" : "Off",
  };
  return (
    <>
      <PageHeader title="Settings" />
      {/* Each setting is one row that says how it's set now, and opens with a tap. One Save covers the first three. */}
      <Card className="!p-0">
        <form key={[p.remindersOn, p.reminderTime, p.reminderDays, p.reminderBy, p.weeklyOn, p.weeklySlot, p.aiEnabled, p.aiRetentionDays].join("|")} action={saveSettings}>
          <div className="divide-y divide-line/60">
            <Row title="Daily check-in reminder" now={summary.reminder}>
              <label className="flex items-center gap-2 text-[15px]"><input type="checkbox" name="remindersOn" defaultChecked={p.remindersOn} className="h-4 w-4 accent-navy" /> Remind me to check in</label>
              <Field label="Time"><input type="time" name="reminderTime" defaultValue={p.reminderTime} className="input max-w-[160px]" /></Field>
              <ReminderDays days={days} />
              <fieldset>
                <legend className="label">How</legend>
                <div className="flex flex-wrap gap-2">
                  {([["EMAIL", "Email"], ["CALENDAR", "Calendar alert"], ["BOTH", "Both"]] as const).map(([k, l]) => (
                    <label key={k} className="cursor-pointer">
                      <input type="radio" name="reminderBy" value={k} defaultChecked={p.reminderBy === k} className="peer sr-only" />
                      <span className="pick block peer-checked:bg-surface peer-checked:text-heading peer-checked:shadow-[0_0_0_2px_rgb(var(--navy)/0.45)]">{l}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <TimezoneField />
              <p className="text-xs text-ink-mute">
                One reminder a day at most, and none once you&apos;ve checked in. The email says only that it&apos;s time to check in, never what you&apos;re working on.
                {" "}Calendar alerts need your calendar link below.
                {!emailAvailable() && " Email reminders aren't switched on for this app yet, so for now use a calendar alert."}
              </p>
            </Row>
            <Row title="Weekly plan email" now={summary.weekly}>
              <label className="flex items-center gap-2 text-[15px]"><input type="checkbox" name="weeklyOn" defaultChecked={p.weeklyOn} className="h-4 w-4 accent-navy" /> Send me my week ahead</label>
              <Field label="When">
                <select name="weeklySlot" defaultValue={p.weeklySlot} className="input max-w-xs">
                  {Object.entries(WEEKLY_SLOTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
                </select>
              </Field>
              <p className="text-xs text-ink-mute">
                One email a week: where you are in your 30 days, your routines, who you&apos;re due to check in with, and your next coaching session.
                It never includes your plan, reflections or scores.
              </p>
            </Row>
            <Row title="Help me with this" now={summary.ai}>
              <label className="flex items-center gap-2 text-[15px]"><input type="checkbox" name="aiEnabled" defaultChecked={p.aiEnabled} className="h-4 w-4 accent-navy" /> Use Help me with this</label>
              <Field label="Keep conversations for (days)" hint="Conversations older than this are deleted automatically.">
                <input type="number" name="aiRetentionDays" min={1} max={365} defaultValue={p.aiRetentionDays} className="input max-w-[160px]" />
              </Field>
            </Row>
          </div>
          <div className="border-t border-line/60 px-5 py-4 sm:px-7"><Submit>Save settings</Submit></div>
        </form>
      </Card>

      <Card className="mt-5 !p-0">
        <div className="divide-y divide-line/60">
          <Row title="My calendar" now={summary.calendar}>
            <p className="text-[15px] text-ink-soft">
              Put your routines from My system, check-ins with your people and coaching sessions on the calendar you already use.
              Change something in the app and your calendar follows.
            </p>
            {feed ? (
              <>
                <div className="flex flex-wrap gap-2">
                  <a href={feed.replace(/^https?:/, "webcal:")} className="btn-quiet !px-4 !py-2 text-sm">Apple Calendar</a>
                  <a href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feed.replace(/^https?:/, "webcal:"))}`} target="_blank" rel="noopener" className="btn-quiet !px-4 !py-2 text-sm">Google Calendar</a>
                  <a href={`https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(feed)}&name=${encodeURIComponent("Both Hands on the Wheel")}`} target="_blank" rel="noopener" className="btn-quiet !px-4 !py-2 text-sm">Outlook</a>
                  <CopyLink url={feed} />
                </div>
                <p className="text-xs text-ink-mute">
                  This link is private. Anyone who has it can see these items, so don&apos;t share it. Calendar apps check for changes on their own schedule,
                  anywhere from a few minutes to about a day. Routines with no day or time stay off the calendar until you add one in My system.
                </p>
                <div className="flex flex-wrap gap-4 text-sm">
                  <form action={setCalendarLink}><input type="hidden" name="mode" value="RESET" /><button className="btn-link">Get a new link (the old one stops working)</button></form>
                  <form action={setCalendarLink}><input type="hidden" name="mode" value="OFF" /><button className="text-ink-mute hover:text-alert">Turn off my calendar link</button></form>
                </div>
              </>
            ) : (
              <form action={setCalendarLink}><input type="hidden" name="mode" value="ON" /><Submit>Put it on my calendar</Submit></form>
            )}
          </Row>
          {/* While The Road to Renewal is hidden, only someone already in it sees the switch, to move to Both Hands. */}
          {(RENEWAL_OPEN || u.edition === "RENEWAL") && (
            <Row title="My book" now={u.edition === "RENEWAL" ? "The Road to Renewal" : "Both Hands on the Wheel"} open={!!sp.book} id="book-row">
              <BookSwitch edition={u.edition} saved={!!sp.book} />
            </Row>
          )}
          {access.state !== "OPEN" && (
            <Row title="Membership" now={memberNow}>
              <Link href="/membership" className="btn-quiet">Open Membership</Link>
            </Row>
          )}
          <Row title="AI conversations" now="Delete them all now">
            <form action={deleteAllConversations}><button className="btn-quiet !text-alert">Delete all AI conversations now</button></form>
          </Row>
        </div>
      </Card>

      <OpenOnHash hash="book" target="book-row" />
      <div className="mt-5"><StartOverForm /></div>
      <div className="mt-5"><DeleteAccountForm /></div>
      <p className="mt-6 text-center text-sm"><Link href="/privacy" className="btn-link">{LEGAL_LINKS.privacy}</Link><span className="mx-2 text-ink-mute">·</span><Link href="/terms" className="btn-link">{LEGAL_LINKS.terms}</Link></p>
    </>
  );
}

/** One setting: its name and how it's set now, closed; the controls when opened. */
function Row({ title, now, open, id, children }: { title: string; now: string; open?: boolean; id?: string; children: React.ReactNode }) {
  return (
    <details id={id} className="group px-5 py-4 sm:px-7" open={open}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
        <span className="min-w-0">
          <span className="block text-[16px] font-medium text-heading">{title}</span>
          <span className="block truncate text-[13px] text-ink-mute">{now}</span>
        </span>
        <span aria-hidden className="text-ink-mute transition group-open:rotate-90">›</span>
      </summary>
      <div className="mt-4 space-y-5">{children}</div>
    </details>
  );
}

function ReminderDays({ days }: { days: Set<string> }) {
  return (
    <fieldset>
      <legend className="label">Days</legend>
      <ReminderDaysInputs days={days} />
    </fieldset>
  );
}

/** Preset day patterns posted as a single comma-separated value. */
function ReminderDaysInputs({ days }: { days: Set<string> }) {
  return (
    <div className="flex flex-wrap gap-2">
      <select name="reminderDays" defaultValue={[...days].sort().join(",")} className="input max-w-xs">
        <option value="1,2,3,4,5">Weekdays</option>
        <option value="0,1,2,3,4,5,6">Every day</option>
        <option value="1,3,5">Mon, Wed, Fri</option>
        <option value="0">Sundays only</option>
      </select>
      <span className="text-xs text-ink-mute self-center">{[...days].map((d) => DAYS[Number(d)]).join(", ")}</span>
    </div>
  );
}
