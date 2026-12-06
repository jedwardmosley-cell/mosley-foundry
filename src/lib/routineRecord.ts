/**
 * The week's record for routines and the daily check-in: what was said on the day, by day.
 * Pure functions, so the same lines show on My week and to a coach the client shares My system with.
 * No totals and no scores. A day with no answer is shown as that, never counted as a miss.
 */
import { scheduleOf } from "./schedule";
import { ROUTINE_ANSWERS, RECORD_WORDS } from "@/content/routineRecord";

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const at = (ymd: string) => new Date(`${ymd}T12:00:00Z`);
const plus = (ymd: string, n: number) => new Date(at(ymd).getTime() + n * 864e5).toISOString().slice(0, 10);
const dayName = (ymd: string) => DAY[at(ymd).getUTCDay()];

/** The seven dates of the week that starts on this Monday. */
export function weekDates(monday: string): string[] {
  return Array.from({ length: 7 }, (_, i) => plus(monday, i));
}

/** The Monday of the week this date is in. */
export function mondayOfYmd(ymd: string): string {
  return plus(ymd, -((at(ymd).getUTCDay() + 6) % 7));
}

/** "Did it Mon, Tue. Didn't Wed. No answer Fri." Groups with nothing in them are left out. */
function sentence(groups: [string, string[]][]): string {
  return groups.filter(([, days]) => days.length).map(([label, days]) => `${label} ${days.join(", ")}.`).join(" ");
}

export type RoutineForRecord = { id: string; title: string; cadence: string; when: string; days?: string; time?: string; createdAt: Date };
export type RoutineLogRow = { commitmentId: string; date: string; did: boolean };

/**
 * One line per routine that repeats on days of the week and has something recorded or missed so far. Days after today are left out.
 * Today is left out too until it has an answer, and so are days before the routine was added.
 */
export function routineWeek(routines: RoutineForRecord[], logs: RoutineLogRow[], monday: string, today: string) {
  const said = new Map(logs.map((l) => [`${l.commitmentId}|${l.date}`, l.did]));
  return routines
    .filter((c) => c.cadence === "DAILY" || c.cadence === "WEEKLY")
    .map((c) => {
      const days = scheduleOf(c).days;
      const since = c.createdAt.toISOString().slice(0, 10);
      const did: string[] = [], didnt: string[] = [], blank: string[] = [];
      for (const date of weekDates(monday)) {
        if (date > today || !days.includes(at(date).getUTCDay())) continue;
        const a = said.get(`${c.id}|${date}`);
        if (a === true) did.push(dayName(date));
        else if (a === false) didnt.push(dayName(date));
        else if (date < today && date >= since) blank.push(dayName(date));
      }
      const line = sentence([[ROUTINE_ANSWERS.did, did], [ROUTINE_ANSWERS.didnt, didnt], [RECORD_WORDS.blank, blank]]);
      return { id: c.id, title: c.title, did, didnt, blank, line };
    })
    // A routine with nothing to say yet this week is left out, so the record never fills space with empty lines.
    .filter((r) => r.line);
}

/** The daily check-in on the development opportunity, the same way: "Done Mon, Tue. Partial Wed. No answer Thu." */
export function checkInWeek(rows: { date: string; status: string }[], monday: string, today: string, since?: string): string {
  const by = new Map(rows.map((r) => [r.date, r.status]));
  const g: Record<string, string[]> = { DONE: [], PARTIAL: [], NOT_YET: [], blank: [] };
  for (const date of weekDates(monday)) {
    if (date > today || (since && date < since)) continue;
    const s = by.get(date);
    if (s && g[s]) g[s].push(dayName(date));
    else if (date < today) g.blank.push(dayName(date));
  }
  return sentence([[RECORD_WORDS.status.DONE, g.DONE], [RECORD_WORDS.status.PARTIAL, g.PARTIAL], [RECORD_WORDS.status.NOT_YET, g.NOT_YET], [RECORD_WORDS.blank, g.blank]]);
}
