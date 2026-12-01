/**
 * The five kinds of people in a life built around growth, from the Vehicle Controls chapter.
 * People lists them with who's named and an Add for each; the Vehicle Controls shows how many are named.
 */
export const PEOPLE_KINDS = [
  { label: "Accountability partner", roles: ["ACCOUNTABILITY_PARTNER"], add: "ACCOUNTABILITY_PARTNER", line: "Who finds out when you don't do what you said" },
  { label: "Mentor", roles: ["MENTOR"], add: "MENTOR", line: "Someone further up the road" },
  { label: "Coach", roles: ["COACH"], add: "COACH", line: "Someone who works with you on the road you're on now" },
  { label: "Mentee", roles: ["MENTEE", "DIRECT_REPORT"], add: "MENTEE", line: "Someone you are developing" },
  { label: "Group", roles: ["GROUP"], add: "GROUP", line: "A group pointed toward growth" },
] as const;
