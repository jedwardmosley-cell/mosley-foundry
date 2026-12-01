import type { PathwayKey } from "./program";
import type { IdentityLevel } from "./identity";
import { LINE_BY_FIELD, afterPrefix, type LineField } from "./forgeLines";

/**
 * IDENTITY EXAMPLES: the author's drafts, kept as written. DRAFT FOR AUTHOR REVIEW.
 * To approve, change IDENTITY_EXAMPLES_STATUS to "approved".
 *
 * Four people, so users can see themselves. Each set has the I am claim and one statement per
 * FORGE letter. Every example must pass the four tests below. Behavior has its own home in
 * My development opportunity (the 30 days of practice) and My system (the routines).
 *
 * Banned words and the "X, not Y" pattern are checked by tests/style.test.ts.
 */
export const IDENTITY_EXAMPLES_STATUS: "draft" | "approved" = "draft";

/** The author's four tests for an identity statement. */
export const IDENTITY_TESTS = [
  "Could it go on a to-do list? Then it's a behavior. Rewrite it.",
  "Could you finish it? Then it's a goal. Rewrite it.",
  "Does it lead to many behaviors? Identity does. A behavior leads to one.",
  "Is it specific to the change you're making? An action doesn't count.",
];

/** The author's definitions, used on screen and by the identity coach. */
export const FOUR_THINGS = {
  goal: "something you reach and finish",
  habit: "something you do on a schedule",
  value: "something you believe in",
  identity: "who you are. It can't be completed, only lived or abandoned",
};

/**
 * Wish words. An identity line is an affirmation, said as true today ("I am a man who does what he says"),
 * never a wish about later. Examples, and anything the AI writes for these boxes, can't use them.
 */
export const ASPIRATION = /\b(wants? to|wish(es)?|will|going to|someday|one day|years? from now|in (a|one|two|three|five|a few) (years?|months?)|growing into|becoming|would rather|would like|hopes?|hoping|trying to|try to|aim(ing)? to|plan(ning)? to|expect(ing)? to)\b/i;

export type ExamplePerson = {
  key: string;
  who: string;
  /** The role, as in "This is about me as a ___". */
  role: string;
  level: IdentityLevel;
  claim: string;
  /** Each line is two or three sentences: who this person is, then what it looks like on a real day. */
  lines: Record<LineField, string>;
  /** The five said as one: a vision paragraph of four to six sentences, said as true today. */
  statement: string;
};

export const EXAMPLE_PEOPLE: ExamplePerson[] = [
  // Each person's five lines use that role's own word, and each line fits its letter as
  // Chapter 9 defines it (forge-source.md): F where you're going, O what it looks like as you
  // get closer, R why you're going (a reason with somebody else's name on it), G the gap and
  // recalculating without ego, E the emotional state it takes. Every line is an affirmation, said as true
  // today: I am, I do, I notice. Never a wish (I want to, I will, someday). Two or three sentences each,
  // so people see that a line takes real thought. Approved by the author.
  {
    key: "owner", role: "owner", who: "Owner", level: "REINVENT",
    claim: "I am the owner of this business, and I lead it.",
    lines: {
      destination: "I am an owner who builds a business that runs without me in the room. My team makes the calls in front of them. I spend my time on where we're going.",
      lineO: "I know I'm on course when the early signs reach me straight, even the bad ones. I know my numbers before anyone asks. Customers tell me what they would change, and I notice when a good employee goes quiet.",
      why: "This matters to me because twelve people pay their rent from this business, and my family counts on it too. I carry their names with me when the work gets heavy.",
      lineG: "To close the gap, I am learning to name what I don't know and go learn it. I ask for help early, before a problem gets expensive. I get it wrong in front of my team, and then I get it right.",
      lineE: "When it gets hard, I stay calm, even when money is tight. Fear rides along, and I keep the wheel. On the hardest weeks, my team sees someone thinking clearly.",
    },
    statement: "I am an owner who builds a business that runs without me in the room. I read the early signs straight, I know my numbers before anyone asks, and I hear what customers would change. I build this for my family and for the twelve people who pay their rent because it exists. I name what I don't know and go learn it, out loud, in front of my team. When money is tight, I stay calm and keep the wheel.",
  },
  {
    key: "manager", role: "manager", who: "Newly promoted manager", level: "ROLE",
    claim: "I am a manager. My results come through other people.",
    lines: {
      destination: "I am a manager measured by what my team can do. My team handles the hard calls without waiting on me. Their wins are my wins.",
      lineO: "I know I'm on course when my team tells me what they almost didn't say. I catch the pause in a one-on-one, the person who stopped speaking up, the project that sounds fine and isn't. I ask the second question.",
      why: "This matters to me because someone made hard days easier for me, and my team deserves the same. The people who report to me are the reason I lead.",
      lineG: "To close the gap, I am learning to take correction without getting defensive. When someone tells me I got it wrong, I thank them and ask what they'd do instead. My team tells me the truth because it's safe to.",
      lineE: "When it gets hard, I am the same manager. My team never has to guess who shows up. When a deadline slips or my boss pushes, I breathe first and answer second.",
    },
    statement: "I am a manager whose team wins without me. I notice what my people almost say, and I ask the second question before I move on. I make hard days easier for them, the way someone once did for me. I take correction without getting defensive, so the truth is safe to tell me. On the hard days I'm the same person, and my team never has to guess who shows up.",
  },
  {
    key: "project", role: "project lead", who: "Project lead, tough assignment", level: "CORE",
    claim: "I am the right project lead for this, and I belong in the seat.",
    lines: {
      destination: "I am a project lead who brings order to hard things. My projects finish, and they finish right. I keep the finish line in front of the team, especially when the middle gets messy.",
      lineO: "I know I'm on course when I hear the truth about where the project stands. I ask for the real status, I check the work myself, and I flag risks while there's still time. A green status report doesn't fool me.",
      why: "This matters to me because these people have lives outside this project. I get my team to the finish without burning them out. They finish proud of the work and glad they were on it.",
      lineG: "To close the gap, I am learning to change the plan when the road changes, without taking it personally. A missed milestone teaches me something. I adjust, I tell people why, and I keep moving.",
      lineE: "When it gets hard, I stay calm on deadline. Pressure tells me what matters. It never tells me who I am.",
    },
    statement: "I am the project lead who brings order to hard things. I get the truth about where we stand, and I flag risks while there's still time to fix them. I bring my team to the finish without burning them out, because they have lives outside this work. When the road changes, I change the plan without taking it personally. Pressure tells me what matters, and it never tells me who I am.",
  },
  {
    key: "pastor", role: "pastor", who: "Pastor stepping into the lead role", level: "ROLE",
    claim: "I am called to lead this church as its pastor, and preaching is one part of that.",
    lines: {
      destination: "I am a pastor to the whole house, including the parts I didn't build. I lead this church toward a table where every generation has a seat. I measure my years by the people who grew.",
      lineO: "I know I'm on course when the people are healthy, whatever the size of the room. I notice who stopped coming, who serves until they're empty, and who hasn't been asked how they're doing. Those signs guide me.",
      why: "This matters to me because God put these people in my care. I remember the families who trusted us in their worst week. They are why I said yes to this call.",
      lineG: "To close the gap, I am learning to hear correction and keep leading. I listen to the elders and members who disagree with me, because some of them see what I can't. I grow in front of my church.",
      lineE: "When it gets hard, I rest in my calling, even when I'm criticized. My worth rests in the One who called me. I listen to a complaint with an open face and a quiet heart.",
    },
    statement: "I am a pastor to the whole house, including the parts I didn't build. I watch the health of the people more than the size of the room, and I notice who has gone quiet. I lead for the people God put in my care, and I remember the families who trusted us in their worst week. I hear correction and keep leading, because I grow in front of my church. When I'm criticized, I stand secure in my calling and listen with a quiet heart.",
  },
  {
    key: "parent", role: "parent", who: "Parent", level: "CORE",
    claim: "I am the parent my kids can count on.",
    lines: {
      destination: "I am a parent who raises kids who stand on their own. My kids make good choices when I'm not in the room. Every hard conversation we have today builds that.",
      lineO: "I know I'm on course when my kids tell me how they're really doing. I catch the quiet dinner, the closed door, the joke with an edge to it. I ask, and I listen longer than feels comfortable.",
      why: "This matters to me because the world is hard on my kids, and home is their safe place. At home they tell me the truth without being afraid of me.",
      lineG: "To close the gap, I am learning to say I got it wrong and start again. When I snap or miss something, I go back and own it. My kids learn how to repair things by watching me do it.",
      lineE: "When it gets hard, I am the calm one in my house. When everyone else gets loud, I get quieter. My kids bring me bad news because I make it better.",
    },
    statement: "I am the parent my kids can count on. I raise them to stand on their own, and every hard conversation today builds that. I notice the small signs of how they're really doing, and I listen longer than feels comfortable. Home is the safe place, where they tell me the truth without being afraid of me. When I get it wrong I own it and start again, and when the day falls apart, I'm the calm one.",
  },
  {
    key: "coach", role: "coach", who: "New coach", level: "ROLE",
    claim: "I am a coach. My work is growing the person in front of me.",
    lines: {
      destination: "I am a coach measured by what my clients can do without me. My clients lead in ways they didn't think they could. Everything I do builds toward the day they don't need me.",
      lineO: "I know I'm on course when I hear what sits under the question. I notice when a client's energy drops, when a story keeps coming back, when they say yes too fast. I name what I see and let them decide what it means.",
      why: "This matters to me because someone believed in me before I believed in myself, and it changed the direction of my life. Every client gets that belief from the first session.",
      lineG: "To close the gap, I am learning to keep working on the craft. I ask for feedback, I read, and I take my hard questions to my own coach. I change course when a client shows me something new.",
      lineE: "When it gets hard, I stay settled, even when a client pushes back. Their frustration is information, and I meet it with curiosity. I stay present when the session gets tense.",
    },
    statement: "I am a coach who believes in people before they believe in themselves. I listen for what sits under the question, and I name what I see. Someone did that for me once, and every client gets that belief from the first session. I keep learning the craft and change course when a client shows me something new. When a client pushes back I stay settled and curious, and everything I do builds toward the day they don't need me.",
  },
  {
    key: "employee", role: "employee", who: "Employee", level: "CORE",
    claim: "I am a leader where I work, with or without the title.",
    lines: {
      destination: "I am an employee people trust with more. My manager hands me the hard projects because I deliver. I do today's work like the job I'm headed for.",
      lineO: "I know I'm on course when my work lands well. I notice when a customer leaves happy, when a coworker is stuck, and when my manager's priorities change. I ask what good looks like before I start.",
      why: "This matters to me because people depend on what I do. My paycheck matters, and so do the customers and coworkers who need my part done right. I take pride in the work with my name on it.",
      lineG: "To close the gap, I am learning to ask for feedback and use it. When I don't know how to do something, I say so and I learn it. Coaching makes me better, so I go looking for it.",
      lineE: "When it gets hard, I stay professional. When a customer yells or a coworker drops the ball, I keep my voice even and focus on the fix. I handle my frustration away from the work.",
    },
    statement: "I am a leader where I work, with or without the title. I do today's work like the job I'm headed for, and people trust me with more. I pay attention to how my work lands and who depends on it, and I take pride in what has my name on it. I ask for feedback and use it, because coaching makes me better. When things get tense, I keep my voice even and focus on the fix.",
  },
  {
    key: "teacher", role: "teacher", who: "Teacher", level: "CORE",
    claim: "I am a teacher, and I lead a room full of futures.",
    lines: {
      destination: "I am a teacher whose students leave my class able to think for themselves. By June they ask better questions than they did in September. I plan every unit with that in mind.",
      lineO: "I know I'm on course when I see the student behind the grade. I see who stopped raising a hand, who is tired every Monday, who finishes fast and is bored. I check in before the report card tells me what I could have seen.",
      why: "This matters to me because some of my students have no other adult cheering for them. For a few hours a day, I am that adult.",
      lineG: "To close the gap, I am learning to teach it another way. When a lesson flops, I ask my students what didn't work. I watch other teachers and borrow what works.",
      lineE: "When it gets hard, I stay calm, even when the room gets loud. A student's bad day stays their bad day. I lower my voice and get curious about what's going on.",
    },
    statement: "I am a teacher who sees the student behind the grade. My students leave my class able to think for themselves and ask better questions than when they came. I show up for the ones who need it most, and for a few hours a day I am the adult cheering for them. I keep learning how to teach, and when a lesson flops I teach it another way. When the room gets loud, I get quiet and curious.",
  },
  {
    key: "nurse", role: "nurse", who: "Nurse", level: "CORE",
    claim: "I am a nurse, and I lead at the bedside.",
    lines: {
      destination: "I am a nurse other nurses come to. I train the new grads, and I keep the unit at its best. I bring the standard with me onto every shift.",
      lineO: "I know I'm on course when I catch the small change before it becomes a big one. I notice the patient who is quieter than this morning, the family member who is scared to ask, the coworker running on empty. I speak up when something feels off.",
      why: "This matters to me because every patient is somebody's whole world. When the shift is long and the charting piles up, I think of the families waiting by the phone. They trust us with the people they love most.",
      lineG: "To close the gap, I am learning to keep growing after the license. When I miss something, I own it and I learn what to do differently. I ask the experienced nurses questions, and I'm better for it.",
      lineE: "When it gets hard, I keep a clear head, even when the floor gets chaotic. I feel the stress, and I still give the next patient my full attention. I take care of myself after the shift, so I come back strong.",
    },
    statement: "I am a nurse who leads at the bedside, and other nurses come to me. I catch the small change before it becomes a big one, and I speak up when something feels off. Every patient is somebody's whole world, and their families trust us with the people they love most. I keep learning after the license and own what I miss. When the floor gets chaotic, I keep a clear head and give the next patient my full attention.",
  },
  {
    key: "sales", role: "salesperson", who: "Salesperson", level: "CORE",
    claim: "I am a salesperson who earns trust before I earn the sale.",
    lines: {
      destination: "I am a salesperson with a book of clients who come back and send their friends. Most of my business comes from referrals. I sell today like I'll see these people again.",
      lineO: "I know I'm on course when I read the signals before the numbers. I notice when a client stops returning calls, when a deal sounds too easy, and which conversations lead to real orders. I track what I do as closely as what I close.",
      why: "This matters to me because I provide for the people I love, and my clients trust me to help them decide well. A sale that hurts the client is a loss. I'm proud of every deal I sign.",
      lineG: "To close the gap, I am learning to hear why I lost a deal. I ask the client and I listen without arguing. My pitch gets better because I hear what isn't working.",
      lineE: "When it gets hard, I stay level, even through a bad month. A no is about the deal, and my worth stays where it is. I make the next call with the same energy as the first one.",
    },
    statement: "I am a salesperson who earns trust before the sale. I build a book of clients who come back and send their friends, and I sell like I'll see these people again. I provide for the people I love by helping clients make good decisions, and a sale that hurts the client is a loss. I learn from every lost deal and listen without arguing. In a bad month I'm the same person as in a good one, and I make the next call with full energy.",
  },
];

/** The person shown first for each pathway when their seat matches nobody: the one most like the client. */
const ORDER: Record<PathwayKey, string[]> = {
  PERSONAL: ["project", "parent", "employee", "teacher", "nurse", "sales", "manager", "coach", "pastor", "owner"],
  LEADING_OTHERS: ["manager", "pastor", "coach", "project", "teacher", "nurse", "parent", "employee", "sales", "owner"],
  ENTREPRENEURIAL: ["owner", "sales", "project", "manager", "coach", "pastor", "employee", "teacher", "nurse", "parent"],
};

/** The written example for whatever seat the person typed: "store owner" is the owner, "RN" the nurse. Null when none fits. */
export function seatKey(role: string | null | undefined): string | null {
  const r = ` ${(role ?? "").toLowerCase()} `;
  if (!r.trim()) return null;
  const map: [RegExp, string][] = [
    [/pastor|minister|priest|ministry|church|clergy|chaplain/, "pastor"],
    [/project|team lead|program lead|\blead\b/, "project"],
    [/owner|founder|ceo|entrepreneur|business|self-employed/, "owner"],
    [/manager|supervisor|director|boss|head of|foreman/, "manager"],
    [/parent|\bmom\b|\bdad\b|mother|father|stepparent|guardian/, "parent"],
    [/coach|mentor|consultant/, "coach"],
    [/teacher|educator|professor|instructor|tutor/, "teacher"],
    [/nurse|\brn\b|\blpn\b|nursing|caregiver/, "nurse"],
    [/sales|account exec|realtor|real estate|\brep\b|recruiter/, "sales"],
    [/employee|team member|staff|worker|associate|individual contributor|analyst|specialist|technician|assistant/, "employee"],
  ];
  return map.find(([re]) => re.test(r))?.[1] ?? null;
}

/** How many example people to show under each question: their own seat first, then a few others. */
const SHOWN = 4;

/**
 * People in the order most like the client: their own seat first (written for them by the AI when there is one,
 * otherwise the written example for that seat), then the same kind of change, then the pathway order.
 */
export function peopleFor(pathway: PathwayKey, role = "", level = "", own?: ExamplePerson | null): ExamplePerson[] {
  const key = seatKey(role);
  const score = (p: ExamplePerson) => (key && p.key === key ? 2 : 0) + (level && p.level === level ? 1 : 0);
  const written = ORDER[pathway].map((k) => EXAMPLE_PEOPLE.find((p) => p.key === k)!).sort((a, b) => score(b) - score(a));
  return (own ? [own, ...written.filter((p) => p.key !== key)] : written).slice(0, SHOWN);
}

/** Drops the leading "I am" so an example can fill a box that already shows it. */
export const afterIAm = (s: string) => s.replace(/^I am\s+/, "");
/** Drops a statement's own starter ("This matters to me because", and so on), for the same reason. */
const afterStarter = (field: LineField | "claim" | "statement", s: string) => (field === "claim" || field === "statement" ? afterIAm(s) : afterPrefix(LINE_BY_FIELD[field].prefix, s) ?? s);

/** Example groups for one statement (or for the I am claim when field is "claim"). */
const KIND_NAME: Record<string, string> = { CORE: "core alignment", ROLE: "role transition", REINVENT: "reinvention" };

export function exampleGroups(field: LineField | "claim" | "statement", pathway: PathwayKey, role = "", level = "", own?: ExamplePerson | null) {
  return peopleFor(pathway, role, level, own).map((p) => ({ label: `${p.who}, ${KIND_NAME[p.level]}`, options: [afterStarter(field, field === "claim" ? p.claim : field === "statement" ? p.statement : p.lines[field])] }));
}

/** Placeholder text for a box: the closest person's statement. */
export function examplePlaceholder(field: LineField | "claim" | "statement", pathway: PathwayKey, role = "", level = "", own?: ExamplePerson | null) {
  const p = peopleFor(pathway, role, level, own)[0];
  return afterStarter(field, field === "claim" ? p.claim : field === "statement" ? p.statement : p.lines[field]);
}
