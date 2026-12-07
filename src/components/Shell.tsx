import Link from "next/link";
import type { ReactNode } from "react";
import type { CurrentUser } from "@/lib/auth";
import { NavLink } from "./NavLink";
import { BrandMark } from "./BrandMark";
import { signOut } from "@/app/actions/auth";
import { editionOf } from "@/lib/edition";
import { stoppingWords } from "@/content/stopping";

// Client menu. The plan and its five parts come first, in order; the tools sit together below.
// On the phone, the bar up top covers the setup steps, so the tab bar holds Today, My plan, My system, My coach and More.
const PARTICIPANT_NAV: NavItem[] = [
  { href: "/dashboard", label: "Today", mobile: true, tabOrder: 1 },
  { href: "/plan", label: "My plan", mobile: true, tabOrder: 2, group: "My plan" },
  { href: "/identity", label: "Who I am", group: "My plan" },
  { href: "/assessment", label: "Where I am", group: "My plan" },
  { href: "/focus", label: "My development opportunity", group: "My plan" },
  { href: "/road", label: "My system", mobile: true, tabOrder: 3, group: "My plan" },
  { href: "/road#people", label: "My people", group: "My plan" },
  { href: "/reflect", label: "My week", group: "My plan" },
  { href: "/tone", label: "Set the Tone", group: "Tools" },
  { href: "/glovebox", label: "The Glove Box", group: "Tools" },
  { href: "/companion", label: "Help me with this", group: "Tools" },
  { href: "/coaching", label: "Coaching", tab: "My coach", mobile: true, tabOrder: 4, group: "Support" },
  { href: "/more", label: "More", mobile: true, tabOrder: 5, desktop: false },
  { href: "/more", label: "More", group: "Support" },
];
type NavItem = { href: string; label: string; tab?: string; mobile?: boolean; desktop?: boolean; group?: string; tabOrder?: number };
const GUIDE_TAB = { href: "/guide", label: "Guide" };

const COACH_NAV = [
  { href: "/coach", label: "My clients", mobile: true },
  { href: "/coach/cohorts", label: "Cohorts", mobile: true },
];
const ADMIN_NAV = [
  { href: "/admin", label: "Programs", mobile: true },
  { href: "/admin/people", label: "People", mobile: true },
  { href: "/admin/reports", label: "Reports", mobile: true },
  { href: "/admin/content", label: "Content review", tab: "Review" },
  { href: "/admin/codes", label: "Access codes", tab: "Codes", mobile: true },
];

export function Shell({ user, children, journey }: { user: CurrentUser; children: ReactNode; journey?: ReactNode }) {
  // The edition sets the name and the colors. Everything else is the same app.
  const ed = editionOf(user.edition);
  // What I'm stopping sits in My system, named for the edition.
  const participantNav = PARTICIPANT_NAV.flatMap((n) => n.href === "/road#people" ? [{ href: "/road?open=stopping#stopping", label: stoppingWords(user.edition).name, group: "My plan" }, n] : [n]);
  const nav = user.role === "COACH" ? [...COACH_NAV, GUIDE_TAB] : user.role === "ADMIN" ? (user.alsoCoach ? [...ADMIN_NAV, ...COACH_NAV, GUIDE_TAB] : [...ADMIN_NAV, GUIDE_TAB]) : participantNav;
  return (
    <div className={`min-h-screen md:flex ${ed.className}`}>
      <aside className="hidden md:flex md:w-64 md:flex-col md:px-5 md:py-7 md:sticky md:top-0 md:h-screen md:border-r md:border-line/50">
        <Brand name={ed.name} tagline={ed.tagline} />
        <nav className="mt-8 flex-1 space-y-0.5 overflow-y-auto" aria-label="Main">
          {(nav as NavItem[]).filter((n) => n.desktop !== false).map((n, i, all) => (
            <div key={n.href + n.label}>
              {/* A group starts with its name. When its first entry has the same name ("My plan"), the entry is the heading: a gap, no repeat. */}
              {n.group && n.group !== all[i - 1]?.group && (n.group === n.label
                ? <div className="mt-6" aria-hidden />
                : <p className={`mt-6 mb-1.5 px-3 text-[10.5px] font-bold ${n.group === "My plan" ? "text-gold" : "text-ink-mute"}`}>{n.group}</p>)}
              <NavLink href={n.href} variant="side">{n.label}</NavLink>
            </div>
          ))}
        </nav>
        <UserBox user={user} />
      </aside>

      <div className="flex-1 min-w-0">
        <header className="md:hidden flex items-center justify-between px-4 pb-2.5 pt-[calc(0.625rem+env(safe-area-inset-top))] sticky top-0 z-20 bg-paper border-b border-line/50">
          <Brand compact name={ed.name} tagline={ed.tagline} />
          <AccountMenu user={user} />
        </header>
        {user.isDemo && (
          <p className="mx-auto w-fit mt-2 md:mt-4 rounded-full leading-tight bg-ink/[0.06] px-3 py-1 text-[12px] text-ink-mute">
            Demo account. All people and data are fictional.
          </p>
        )}
        <main className="mx-auto w-full max-w-3xl px-4 sm:px-8 pt-3 sm:pt-10 pb-[calc(6.5rem+env(safe-area-inset-bottom))] md:pb-14">{journey}<div className="rise">{children}</div></main>
      </div>

      {/* Phone: a solid menu bar along the bottom, clear of the home indicator. Clients also get a round button for Help me with this. */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 flex items-center gap-2 border-t border-line/60 bg-paper px-3 pt-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))]">
        <nav aria-label="Primary" className="flex-1 min-w-0 flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden px-1 max-[359px]:px-0.5 rounded-full border border-line/50 bg-card shadow-[0_16px_40px_-14px_rgb(0_0_0/0.35)]">
          {(nav as NavItem[]).filter((n) => n.mobile).sort((a, b) => (a.tabOrder ?? 0) - (b.tabOrder ?? 0)).map((n) => (
            <NavLink key={n.href} href={n.href} variant="tab">{n.tab ?? n.label}</NavLink>
          ))}
        </nav>
        {user.role === "PARTICIPANT" && (
          <Link href="/companion" aria-label="Help me with this" className="h-[54px] w-[54px] shrink-0 grid place-items-center rounded-full text-white shadow-[0_16px_36px_-12px_rgb(var(--navy-deep)/0.8)] bg-[linear-gradient(160deg,rgb(var(--navy)),rgb(var(--navy-deep)))]">
            <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden><path d="M12 5v14M5 12h14" /><path d="M18.5 2.5l.7 1.6 1.6.7-1.6.7-.7 1.6-.7-1.6-1.6-.7 1.6-.7z" fill="currentColor" stroke="none" /></svg>
          </Link>
        )}
      </div>
    </div>
  );
}

function Brand({ compact = false, name, tagline }: { compact?: boolean; name: string; tagline: string }) {
  return (
    <Link href="/" className="flex items-center gap-2.5">
      <BrandMark size={compact ? 26 : 30} className="text-heading shrink-0" />
      <span>
        <span className="block font-sans font-extrabold text-heading text-[18px] leading-none tracking-[-0.01em]">{name}</span>
        {!compact && <span className="block mt-1.5 text-[13px] text-ink-mute">{tagline}</span>}
      </span>
    </Link>
  );
}

const initials = (name: string) => name.split(" (")[0].split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

/** Phone: the person's initials open a small menu with password and sign out. */
function AccountMenu({ user }: { user: CurrentUser }) {
  return (
    <details className="relative">
      <summary className="list-none cursor-pointer grid h-9 w-9 place-items-center rounded-full bg-navy/10 text-[13px] font-semibold text-heading" aria-label="Account">{initials(user.name)}</summary>
      <div className="absolute right-0 mt-2 w-52 rounded-2xl bg-card p-2 text-[15px] shadow-[0_20px_44px_-16px_rgb(0_0_0/0.4)] border border-line/50">
        <p className="px-3 pt-1.5 pb-2 text-sm text-ink-mute truncate">{user.name}</p>
        {user.role !== "PARTICIPANT" && <Link href="/guide" className="block rounded-xl px-3 py-2 hover:bg-ink/[0.05]">Guide</Link>}
        <Link href="/account/password" className="block rounded-xl px-3 py-2 hover:bg-ink/[0.05]">Change password</Link>
        <form action={signOut}><button className="w-full text-left rounded-xl px-3 py-2 hover:bg-ink/[0.05]">Sign out</button></form>
      </div>
    </details>
  );
}

/** Desktop: the person's initials and name open a small menu with password and sign out. */
function UserBox({ user }: { user: CurrentUser }) {
  const role = user.role === "ADMIN" && user.alsoCoach ? "Administrator and coach" : ({ PARTICIPANT: "Participant", COACH: "Coach", ADMIN: "Administrator" } as Record<string, string>)[user.role];
  return (
    <details className="relative border-t border-line/60 pt-4">
      <summary className="list-none cursor-pointer flex items-center gap-2.5 rounded-xl p-1.5 -m-1.5 hover:bg-ink/[0.04]" aria-label="Account">
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-navy/10 text-xs font-semibold text-heading">{initials(user.name)}</span>
        <span className="min-w-0">
          <span className="block text-sm font-medium text-ink truncate">{user.name}</span>
          <span className="block text-xs text-ink-mute">{role}</span>
        </span>
      </summary>
      <div className="absolute bottom-full left-0 mb-2 w-52 rounded-2xl bg-card p-2 text-[15px] shadow-[0_20px_44px_-16px_rgb(0_0_0/0.4)] border border-line/50">
        <Link href="/account/password" className="block rounded-xl px-3 py-2 hover:bg-ink/[0.05]">Change password</Link>
        <form action={signOut}><button className="w-full text-left rounded-xl px-3 py-2 hover:bg-ink/[0.05]">Sign out</button></form>
      </div>
    </details>
  );
}
