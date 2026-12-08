/**
 * What I'm stopping: which fasts are running today, and the week's record in words.
 * Pure functions. No counts and no days in a row: a day is kept, slipped, or has no answer.
 */
import { weekDates } from "./routineRecord";
import { STOPPING_COMMON } from "@/content/stopping";
import { RECORD_WORDS } from "@/content/routineRecord";

export type FastRow = { id: string; title: string; startsOn: string; endsOn: string; endedOn: string };
export type FastLogRow = { fastId: string; date: string; kept: boolean };

/** The last day the fast runs: the day it was ended, or its end date. Empty: still going. */
export const lastDay = (f: FastRow) => [f.endedOn, f.endsOn].filter(Boolean).sort()[0] ?? "";

/** Running on this day: started, and not past its last day. */
export const isRunning = (f: FastRow, day: string) => f.startsOn <= day && (!lastDay(f) || day <= lastDay(f));

/** Finished by this day: ended early, or past its end date. */
export const isFinished = (f: FastRow, day: string) => !!f.endedOn || (!!f.endsOn && f.endsOn < day);

const DAY = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const dayName = (ymd: string) => DAY[new Date(`${ymd}T12:00:00Z`).getUTCDay()];

/** "Kept it Mon, Tue. Slipped Wed. No answer Thu." Today shows only once answered. Empty when there is nothing to say. */
export function fastWeek(fasts: FastRow[], logs: FastLogRow[], monday: string, today: string) {
  const said = new Map(logs.map((l) => [`${l.fastId}|${l.date}`, l.kept]));
  return fasts
    .map((f) => {
      const g: [string, string[]][] = [[STOPPING_COMMON.kept, []], [STOPPING_COMMON.slipped, []], [RECORD_WORDS.blank, []]];
      for (const date of weekDates(monday)) {
        if (date > today || !isRunning(f, date)) continue;
        const a = said.get(`${f.id}|${date}`);
        if (a === true) g[0][1].push(dayName(date));
        else if (a === false) g[1][1].push(dayName(date));
        else if (date < today) g[2][1].push(dayName(date));
      }
      const line = g.filter(([, d]) => d.length).map(([label, d]) => `${label} ${d.join(", ")}.`).join(" ");
      return { id: f.id, title: f.title, line };
    })
    .filter((r) => r.line);
}
