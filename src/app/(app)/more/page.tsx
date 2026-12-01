import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";

// Each place in the app, with a few words on what it's for. One line each, so the list reads at a glance.
const GROUPS: [string, [string, string, string][]][] = [
  ["FORGE", [
    ["/identity", "The Driver's Seat", "Who you are: your five lines"],
    ["/assessment", "The Rules of the Road", "Where I am on the five rules"],
    ["/tone", "Set the Tone", "How you talk to yourself and others"],
    ["/glovebox", "The Glove Box", "Your power statements"],
  ]],
  ["Discipline by Design", [
    ["/focus", "The Windshield: 30-day focus", "What you're practicing now"],
    ["/road", "The Vehicle Controls", "Routines, planning time, people"],
    ["/road#people", "My people", "Who's in your corner, check-ins"],
    ["/reflect", "The Mirrors", "Look back at your week"],
    ["/season", "Season", "Three rounds of 30 days"],
  ]],
  ["Support", [
    ["/coaching", "Coaching", "Sessions and exercises"],
    ["/companion", "Help me with this", "Think it through, practice a talk"],
    ["/feedback", "My feedback", "A 360 or EQ-i, in your words"],
    ["/pathway", "My pathway", "Your program's segments"],
    ["/library", "Library", "The FORGE framework"],
  ]],
  ["Mine", [
    ["/journal", "Private journal", "Only you see it"],
    ["/history", "History & export", "Your development over time"],
    ["/sharing", "Sharing", "What your coach can see"],
    ["/guide", "Guide", "How each part works"],
    ["/settings", "Settings", "Reminders, calendar, your book"],
    ["/account/password", "Change password", ""],
  ]],
];

export default async function MorePage() {
  await requireUser("PARTICIPANT");
  return (
    <>
      <PageHeader title="More" />
      {GROUPS.map(([title, links]) => (
        <section key={title} className="mb-5">
          <h2 className="eyebrow mb-1.5">{title}</h2>
          <ul className="card !p-0 divide-y divide-line">
            {links.map(([href, label, hint]) => (
              <li key={href}>
                <Link href={href} className="flex items-baseline justify-between gap-3 px-5 py-3 hover:bg-paper">
                  <span className="font-medium">{label}</span>
                  {hint && <span className="truncate text-right text-[13px] text-ink-mute">{hint}</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
