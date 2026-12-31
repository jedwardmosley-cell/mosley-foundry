import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { PageHeader } from "@/components/ui";
import { membershipStartsOn } from "@/lib/membership";

// Each place in the app, with a few words on what it's for. One line each, so the list reads at a glance.
const GROUPS: [string, [string, string, string][]][] = [
  ["Start here", [
    ["/welcome", "Welcome video", "How it all fits, in ninety seconds"],
    ["/both-hands-guide.pdf", "The complete guide", "Every part, with pictures (PDF)"],
  ]],
  ["My plan", [
    ["/plan", "My plan", "Everything on one page"],
    ["/identity", "Who I am", "Your seat, five FORGE statements, My statement"],
    ["/assessment", "Where I am", "Today, on the five rules"],
    ["/focus", "My development opportunity", "What you're working on for 30 days"],
    ["/road", "My system", "Routines, planning time, people"],
    ["/reflect", "My week", "Look back, then plan the next one"],
    ["/chapters", "Chapter by chapter", "The book, one chapter a week"],
    ["/season", "My season", "Three rounds of 30 days"],
  ]],
  ["Tools", [
    ["/tone", "Set the Tone", "How you talk to yourself and others"],
    ["/glovebox", "The Glove Box", "Your power statements"],
    ["/companion", "Help me with this", "Think it through, practice a talk"],
    ["/feedback", "My feedback", "A 360 or EQ-i, in your words"],
    ["/journal", "Private journal", "Only you see it"],
    ["/library", "Library", "The FORGE framework"],
    ["/guide", "Guide", "How each part works"],
  ]],
  ["Coaching", [
    ["/coaching", "Coaching", "Sessions and exercises"],
    ["/pathway", "My pathway", "Your program's segments"],
    ["/sharing", "Sharing", "What your coach can see"],
  ]],
  ["Mine", [
    ["/history", "History & export", "Your development over time"],
    ["/settings", "Settings", "Reminders, calendar, your book"],
    ["/account/password", "Change password", ""],
    ["/privacy", "Privacy policy", "What the app keeps and who sees it"],
    ["/terms", "Terms", "The terms for using the app"],
  ]],
];

export default async function MorePage() {
  const u = await requireUser("PARTICIPANT");
  // Membership shows once it has started, and not for accounts that never pay in the app.
  const groups = membershipStartsOn() && !u.isDemo
    ? GROUPS.map(([t, l]) => [t, t === "Mine" ? [["/membership", "Membership", "Your free 30 days, or your membership"], ...l] : l] as typeof GROUPS[number])
    : GROUPS;
  return (
    <>
      <PageHeader title="More" />
      {groups.map(([title, links]) => (
        <section key={title} className="mb-5">
          {/* The first group opens with a row of the same name ("My plan"), so its heading is for screen readers only. */}
          <h2 className={links[0][1] === title ? "sr-only" : "eyebrow mb-1.5"}>{title}</h2>
          <ul className="card !p-0 overflow-hidden divide-y divide-line">
            {links.map(([href, label, hint]) => (
              <li key={href}>
                {href.endsWith(".pdf") ? (
                  // A file opens in its own tab; the app's link would try to load it as a page.
                  <a href={href} target="_blank" rel="noopener" className="block px-5 py-3 hover:bg-paper sm:flex sm:items-baseline sm:justify-between sm:gap-3">
                    <span className="block font-medium sm:shrink-0">{label}</span>
                    {hint && <span className="block text-[13px] text-ink-mute sm:truncate sm:text-right">{hint}</span>}
                  </a>
                ) : (
                  <Link href={href} className="block px-5 py-3 hover:bg-paper sm:flex sm:items-baseline sm:justify-between sm:gap-3">
                    <span className="block font-medium sm:shrink-0">{label}</span>
                    {hint && <span className="block text-[13px] text-ink-mute sm:truncate sm:text-right">{hint}</span>}
                  </Link>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
