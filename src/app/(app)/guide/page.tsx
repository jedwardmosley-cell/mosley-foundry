import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { canCoach } from "@/lib/roles";
import { CLIENT_GUIDE, COACH_GUIDE, ADMIN_GUIDE, type GuideSection } from "@/content/guide";
import { PageHeader } from "@/components/ui";
import { OpenOnHash } from "@/components/OpenOnHash";
import { WELCOME_FILES } from "@/content/welcome";

export const metadata = { title: "Guide" };

function Sections({ prefix, sections }: { prefix: string; sections: GuideSection[] }) {
  return (
    // One list, every section closed, so the whole guide fits on a screen or two. A link to a section opens it.
    <div className="card !p-0 overflow-hidden divide-y divide-line/60">
      {sections.map((s, i) => (
        <details key={s.id} id={`${prefix}-${s.id}`} className="group scroll-mt-20 px-5 py-4 sm:px-7">
          <summary className="cursor-pointer list-none flex items-center gap-3">
            <span className="w-6 shrink-0 text-[15px] font-bold text-ink-mute">{i + 1}</span>
            <span className="flex-1">
              <span className="block text-[16px] font-medium text-heading">{s.title}</span>
              {s.time && <span className="text-xs text-ink-mute">{s.time}</span>}
            </span>
            <span aria-hidden className="text-ink-mute group-open:rotate-90 transition-transform">›</span>
          </summary>
          <div className="mt-4">
            {s.intro && <p className="text-[15px] leading-relaxed mb-3">{s.intro}</p>}
            <ol className="list-decimal pl-5 space-y-2 text-[15px] leading-relaxed">
              {s.steps.map((t) => <li key={t}>{t}</li>)}
            </ol>
            {s.note && <p className="mt-3 rounded-xl bg-paper p-3 text-sm text-ink-soft">{s.note}</p>}
            {s.link && <Link href={s.link.href} className="btn-quiet mt-4">{s.link.label}</Link>}
          </div>
        </details>
      ))}
    </div>
  );
}

export default async function GuidePage() {
  const u = await requireUser();
  const coach = canCoach(u);
  return (
    <>
      <PageHeader eyebrow="How to use the app" title="Guide">
        Short steps for each part of the app. Tap a section to open it.
      </PageHeader>
      <div className="mb-6 flex flex-wrap gap-3">
        <Link href="/welcome" className="btn-quiet">Watch the welcome video</Link>
        <a href={WELCOME_FILES.guide} target="_blank" rel="noopener" className="btn-quiet">The complete guide (PDF)</a>
      </div>
      <OpenOnHash />

      {u.role === "PARTICIPANT" && <Sections prefix="client" sections={CLIENT_GUIDE} />}

      {u.role === "ADMIN" && (
        <>
          <h2 className="h2 mb-3">For administrators</h2>
          <Sections prefix="admin" sections={ADMIN_GUIDE} />
        </>
      )}

      {coach && (
        <>
          <h2 className={`h2 mb-3 ${u.role === "ADMIN" ? "mt-10" : ""}`}>For coaches</h2>
          <Sections prefix="coach" sections={COACH_GUIDE} />
        </>
      )}

      {u.role !== "PARTICIPANT" && (
        <>
          <h2 className="h2 mt-10 mb-1">What your clients see</h2>
          <p className="muted text-[15px] mb-3">This is the guide your clients get, so you can point them to the right step.</p>
          <Sections prefix="client" sections={CLIENT_GUIDE.map((s) => ({ ...s, link: undefined }))} />
        </>
      )}
    </>
  );
}
