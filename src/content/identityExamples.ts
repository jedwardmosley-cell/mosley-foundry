import type { PathwayKey } from "./program";
import type { IdentityLevel } from "./identity";
import type { LineField } from "./forgeLines";

/**
 * IDENTITY EXAMPLES: the author's drafts, kept as written. DRAFT FOR AUTHOR REVIEW.
 * To approve, change IDENTITY_EXAMPLES_STATUS to "approved".
 *
 * Four people, so users can see themselves. Each set has the I am claim and one statement per
 * FORGE letter. Every example must pass the four tests below. Behavior has its own home in
 * The Windshield (the 30 days of practice) and the Vehicle Controls (the routines).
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

export type ExamplePerson = {
  key: string;
  who: string;
  /** The role, as in "This is about me as a ___". */
  role: string;
  level: IdentityLevel;
  claim: string;
  /** Each line is two or three sentences: who this person is, then what it looks like on a real day. */
  lines: Record<LineField, string>;
  /** The five said as one: a crafted statement of one or two sentences, the kind you'd say out loud. */
  statement: string;
};

export const EXAMPLE_PEOPLE: ExamplePerson[] = [
  // Each person's five lines use that role's own word, and each line fits its letter as
  // Chapter 9 defines it (forge-source.md): F where you're going, O what it looks like as you
  // get closer, R why you're going (a reason with somebody else's name on it), G the gap and
  // recalculating without ego, E the emotional state it takes. Each line is two or three sentences,
  // so people see that a line takes real thought. DRAFT FOR AUTHOR REVIEW.
  {
    key: "owner", role: "owner", who: "Owner", level: "REINVENT",
    claim: "I am the owner of this business. My job is to lead it. Doing every job in it was the old one.",
    lines: {
      destination: "I am an owner building a business that can run without me in the room. In three years my team makes the calls in front of them, and I spend my time on where we're going. I measure myself by what happens on the days I'm not there.",
      lineO: "I am an owner who reads the early signs in my business straight, even when they're bad news. I look at the numbers before anyone asks, ask customers what they'd change, and notice when a good employee goes quiet. I would rather know early than find out late.",
      why: "I am an owner building something my family and my employees can count on. Twelve people pay their rent because this business exists. When the work gets heavy, I remember their names.",
      lineG: "I am an owner who can admit what I don't know and go learn it. When I reach the edge of what I know, I ask for help before the problem gets expensive. Being wrong in front of my team is a price I'll pay to get it right.",
      lineE: "I am an owner who stays calm when money is tight. Fear can ride along, but I keep the wheel. My team watches my face on hard weeks, and they see someone thinking clearly.",
    },
    statement: "I am an owner building a business that runs without me in the room: straight about the numbers, learning out loud, and calm when money is tight, for the people who count on it.",
  },
  {
    key: "manager", role: "manager", who: "Newly promoted manager", level: "ROLE",
    claim: "I am a manager now. My results come through other people.",
    lines: {
      destination: "I am a manager measured by what my team can do. A year from now they handle the hard calls without waiting on me. When I picture success, I picture them winning and me out of the way.",
      lineO: "I am a manager who notices what my team almost says. I catch the pause in a one-on-one, the person who stopped speaking up in meetings, the project that sounds fine and isn't. I ask the second question before I move on.",
      why: "I am the manager who makes hard days easier for my team. I remember the boss who did that for me, and I want to be that for the people who report to me now. They're the reason I took this job.",
      lineG: "I am a manager who can be corrected without getting defensive. When someone on my team tells me I got it wrong, I thank them and ask what they'd do instead. My growth shows up in how safe it is to tell me the truth.",
      lineE: "I am the same manager on hard days. My team never has to guess who shows up. When a deadline slips or my boss pushes, I take a breath before I answer anyone.",
    },
    statement: "I am a manager whose team can win without me. I notice what they almost say, I can be corrected, and I'm the same person on the hard days.",
  },
  {
    key: "project", role: "project lead", who: "Project lead, tough assignment", level: "CORE",
    claim: "I am the right project lead for this, and I belong in the seat.",
    lines: {
      destination: "I am a project lead who brings order to hard things. When this project ends, people will remember it as the one that got done right. I keep the finish line in front of the team, especially when the middle gets messy.",
      lineO: "I am a project lead who wants the truth about where the project stands, even when it's uncomfortable. I ask for the real status, check the work myself, and flag risks while there's still time to fix them. A green status report doesn't fool me.",
      why: "I am the project lead who gets my team to the finish without burning them out. These people have lives outside this project. I want them proud of the work and glad they were on it.",
      lineG: "I am a project lead who changes the plan when the road changes, without taking it personally. A missed milestone tells me what to learn. I adjust, tell people why, and keep moving.",
      lineE: "I am a project lead who stays calm on deadline. Pressure tells me what matters. It doesn't get to tell me who I am.",
    },
    statement: "I am the project lead who brings order to hard things. I want the truth early, I change the plan without ego, and I get my team to the finish proud and in one piece.",
  },
  {
    key: "pastor", role: "pastor", who: "Pastor stepping into the lead role", level: "ROLE",
    claim: "I am called to lead this church as its pastor, and preaching is one part of that.",
    lines: {
      destination: "I am a pastor to the whole house, including the parts I didn't build. I'm leading this church toward a place where every generation has a seat at the table. I measure the years by the people who grew, more than by the programs we added.",
      lineO: "I am a pastor who watches the health of the people more than the size of the room. I notice who stopped coming, who serves until they're empty, and who hasn't been asked how they're doing in months. Those signs tell me more than attendance does.",
      why: "I am a pastor who leads for the people God put in my care. When the meetings run long and the criticism stings, I remember the families who trusted us in their worst week. They are why I said yes to this call.",
      lineG: "I am a pastor who can hear correction and keep leading. I listen to the elders and the members who disagree with me, because some of them see what I can't. I would rather grow in front of my church than pretend I've arrived.",
      lineE: "I am a pastor who is secure in my calling when I'm criticized. I don't need every member's approval to know who I am. I can listen to a complaint with an open face and a quiet heart.",
    },
    statement: "I am a pastor to the whole house: watching the health of the people, leading for those God put in my care, and secure enough in my calling to hear correction and keep going.",
  },
  {
    key: "parent", role: "parent", who: "Parent", level: "CORE",
    claim: "I am the parent my kids can count on.",
    lines: {
      destination: "I am a parent raising kids who can stand on their own. Years from now I want them making good choices when I'm not in the room. Every hard conversation we have today is practice for that.",
      lineO: "I am a parent who notices the small signs of how my kids are really doing. I catch the quiet dinner, the closed door, the joke with an edge to it. I ask, and then I listen longer than feels comfortable.",
      why: "I am a parent who makes home the safe place for my kids. The world will be hard on them. Home is where they can tell me the truth without being afraid of me.",
      lineG: "I am a parent who can say I got it wrong and start again. When I snap or miss something, I go back and own it. My kids learn how to repair things by watching me do it.",
      lineE: "I am the calm parent in my house when the day falls apart. When everyone else gets loud, I get quieter. My kids can bring me bad news and know I won't make it worse.",
    },
    statement: "I am the parent my kids can count on: calm when the day falls apart, quick to say I got it wrong, and raising them to stand on their own.",
  },
  {
    key: "coach", role: "coach", who: "New coach", level: "ROLE",
    claim: "I am a coach now. My work is growing the person in front of me.",
    lines: {
      destination: "I am a coach measured by what my clients can do without me. A year after we finish, I want them leading in ways they didn't think they could. I build toward the day they don't need me.",
      lineO: "I am a coach who listens for what sits under the question. I notice when a client's energy drops, when a story keeps coming back, when they say yes too fast. I name what I see and let them decide what it means.",
      why: "I am a coach who believes in people before they believe in themselves. Someone did that for me once, and it changed the direction of my life. Every client deserves that same belief from the first session.",
      lineG: "I am a coach who keeps learning the craft and changes course when a client shows me something new. I ask for feedback, I read, and I take my own hard questions to my own coach. I expect to be better at this in five years than I am today.",
      lineE: "I am a coach who stays settled when a client pushes back. Their frustration is information, and I don't need to defend myself from it. I stay curious when the session gets tense.",
    },
    statement: "I am a coach who believes in people before they believe in themselves: listening under the question, settled when they push back, and building toward the day they don't need me.",
  },
  {
    key: "employee", role: "employee", who: "Employee who wants to grow", level: "CORE",
    claim: "I am a leader where I work, with or without the title.",
    lines: {
      destination: "I am an employee growing into someone people trust with more. Two years from now I want to be the one my manager hands the hard projects to. I do today's work like the job I want next.",
      lineO: "I am an employee who pays attention to how my work lands. I notice when a customer leaves happy, when a coworker is stuck, and when my manager's priorities change. I ask what good looks like before I start.",
      why: "I am an employee who works for the people who depend on what I do. My paycheck matters, and so do the customers and coworkers who need my part done right. I want to take pride in the work with my name on it.",
      lineG: "I am an employee who asks for feedback and uses it. When I don't know how to do something, I say so and go learn it. I would rather be coached today than stuck in the same place next year.",
      lineE: "I am an employee who stays professional when things get tense. When a customer yells or a coworker drops the ball, I keep my voice even and focus on the fix. I deal with my own frustration later, away from the work.",
    },
    statement: "I am a leader where I work, with or without the title. I do today's work like the job I want next, I ask for feedback and use it, and I keep my head when things get tense.",
  },
  {
    key: "teacher", role: "teacher", who: "Teacher", level: "CORE",
    claim: "I am a teacher, and I lead a room full of futures.",
    lines: {
      destination: "I am a teacher whose students leave my class able to think for themselves. In June I want them asking better questions than they did in September. I plan every unit with that in mind.",
      lineO: "I am a teacher who notices the student behind the grade. I see who stopped raising a hand, who is tired every Monday, who finishes fast and is bored. I check in before the report card tells me something I could have seen.",
      why: "I am a teacher who shows up for the students who need it most. Some of them don't have an adult cheering for them anywhere else. For a few hours a day, I can be that adult.",
      lineG: "I am a teacher who is still learning how to teach. When a lesson flops, I ask my students what didn't work and try it another way the next day. I watch other teachers and borrow what works.",
      lineE: "I am a teacher who stays calm when the room gets loud. A student's bad day doesn't get to become my bad day. I lower my voice and stay curious about what's going on.",
    },
    statement: "I am a teacher who sees the student behind the grade: calm when the room gets loud, still learning my craft, and sending students out able to think for themselves.",
  },
  {
    key: "nurse", role: "nurse", who: "Nurse", level: "CORE",
    claim: "I am a nurse, and I lead at the bedside.",
    lines: {
      destination: "I am a nurse growing into someone other nurses come to. In a few years I want to be the one who trains new grads and keeps the unit at its best. I treat every shift as practice for that.",
      lineO: "I am a nurse who catches the small change before it becomes a big one. I notice the patient who is quieter than this morning, the family member who is scared to ask, the coworker running on empty. I speak up when something feels off.",
      why: "I am a nurse who remembers that every patient is somebody's whole world. When the shift is long and the charting piles up, I think of the families waiting by the phone. They trust us with the people they love most.",
      lineG: "I am a nurse who keeps learning after the license. When I miss something, I own it and find out what I'll do differently. I ask the experienced nurses questions, even when I feel I should already know.",
      lineE: "I am a nurse who keeps a clear head when the floor gets chaotic. I can feel the stress and still give the next patient my full attention. I take care of myself after the shift so I can come back tomorrow.",
    },
    statement: "I am a nurse who leads at the bedside: catching the small change early, remembering every patient is somebody's whole world, and keeping a clear head when the floor gets chaotic.",
  },
  {
    key: "sales", role: "salesperson", who: "Salesperson", level: "CORE",
    claim: "I am a salesperson who earns trust before I earn the sale.",
    lines: {
      destination: "I am a salesperson building a book of clients who come back and send their friends. Three years from now most of my business comes from referrals. I sell today like I'll see these people again.",
      lineO: "I am a salesperson who watches the signals before the numbers. I notice when a client stops returning calls, when a deal sounds too easy, and which conversations lead to real orders. I track what I do as closely as what I close.",
      why: "I am a salesperson who works to provide for the people I love and to help clients make good decisions. A sale that hurts the client isn't a win. I want to be proud of every deal I sign.",
      lineG: "I am a salesperson who learns from every lost deal. When I lose one, I ask the client why and listen without arguing. My pitch gets better because I'm willing to hear what isn't working.",
      lineE: "I am a salesperson who stays level through a bad month. A no is about the deal, and my worth isn't on the line. I make the next call with the same energy as the first one.",
    },
    statement: "I am a salesperson who earns trust before the sale. I learn from every lost deal, I sell like I'll see these people again, and I'm the same person in a bad month as in a good one.",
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

/** Example groups for one statement (or for the I am claim when field is "claim"). */
const KIND_NAME: Record<string, string> = { CORE: "core alignment", ROLE: "role transition", REINVENT: "reinvention" };

export function exampleGroups(field: LineField | "claim" | "statement", pathway: PathwayKey, role = "", level = "", own?: ExamplePerson | null) {
  return peopleFor(pathway, role, level, own).map((p) => ({ label: `${p.who}, ${KIND_NAME[p.level]}`, options: [afterIAm(field === "claim" ? p.claim : field === "statement" ? p.statement : p.lines[field])] }));
}

/** Placeholder text for a box: the closest person's statement. */
export function examplePlaceholder(field: LineField | "claim" | "statement", pathway: PathwayKey, role = "", level = "", own?: ExamplePerson | null) {
  const p = peopleFor(pathway, role, level, own)[0];
  return afterIAm(field === "claim" ? p.claim : field === "statement" ? p.statement : p.lines[field]);
}
