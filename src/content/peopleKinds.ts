/**
 * The five kinds of people in a life built around growth, from My system chapter.
 * People lists them with who's named and an Add for each; My system shows how many are named.
 */
export const PEOPLE_KINDS = [
  { label: "Accountability partner", roles: ["ACCOUNTABILITY_PARTNER"], add: "ACCOUNTABILITY_PARTNER", line: "Knows your plan, checks on you, tells you the truth and notices the wins" },
  { label: "Mentor", roles: ["MENTOR"], add: "MENTOR", line: "Someone further up the road" },
  { label: "Coach", roles: ["COACH"], add: "COACH", line: "Someone who works with you on the road you're on now" },
  { label: "Mentee", roles: ["MENTEE", "DIRECT_REPORT"], add: "MENTEE", line: "Someone you are developing" },
  { label: "Group", roles: ["GROUP"], add: "GROUP", line: "A group pointed toward growth" },
] as const;
