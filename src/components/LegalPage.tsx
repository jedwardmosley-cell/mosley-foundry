import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";
import { LEGAL_CONTACT, LEGAL_LINKS, LEGAL_UPDATED, type LegalSection } from "@/content/legal";

/** The privacy policy and the terms share one plain layout. Both are public, so they read without signing in. */
export function LegalPage({ title, intro, sections, other }: { title: string; intro: string; sections: LegalSection[]; other: { href: string; label: string } }) {
  return (
    <main className="min-h-screen bg-paper px-4 py-10">
      <article className="mx-auto max-w-2xl">
        <Link href="/" className="flex items-center gap-2 text-[13px] text-ink-mute"><BrandMark size={24} className="text-heading" /> Both Hands on the Wheel</Link>
        <h1 className="mt-8 font-sans text-3xl font-extrabold tracking-[-0.01em] text-heading">{title}</h1>
        <p className="mt-1 text-sm text-ink-mute">Last updated {LEGAL_UPDATED}</p>
        <p className="mt-5 text-[16px] leading-relaxed text-ink-soft">{intro}</p>
        {sections.map((s) => (
          <section key={s.heading} className="mt-8">
            <h2 className="h3">{s.heading}</h2>
            {s.paragraphs.map((p) => <p key={p} className="mt-2 text-[15px] leading-relaxed">{p}</p>)}
          </section>
        ))}
        <p className="mt-10 border-t border-line pt-5 text-[15px]">
          {LEGAL_LINKS.contact} <a className="btn-link" href={LEGAL_CONTACT.href} target="_blank" rel="noopener">{LEGAL_CONTACT.label}</a>.
        </p>
        <p className="mt-3 text-sm"><Link className="btn-link" href={other.href}>{other.label}</Link></p>
      </article>
    </main>
  );
}
