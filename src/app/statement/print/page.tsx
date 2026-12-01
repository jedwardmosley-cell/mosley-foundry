import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { FORGE_LINES } from "@/content/forgeLines";
import { editionOf } from "@/lib/edition";
import { PrintButton } from "@/components/PrintButton";

export const metadata = { title: "My statement" };

const RULE_COLORS: Record<string, string> = { F: "#1e2f4a", O: "#5e7a64", R: "#a8792e", G: "#6c6b95", E: "#b05a44" };

/** My statement on one printable page: the statement large, the five lines under it, and a Print button that doesn't print. */
export default async function PrintStatement() {
  const u = await requireUser("PARTICIPANT");
  const [profile, identity] = await Promise.all([
    db.profile.findUnique({ where: { userId: u.id } }),
    db.identityProfile.findUnique({ where: { userId: u.id }, select: { becoming: true, role: true } }),
  ]);
  const statement = (profile?.forgeStatement || identity?.becoming || "").trim();
  const book = editionOf(u.edition);
  const lines = FORGE_LINES.map((l) => ({ l, text: (profile?.[l.field] ?? "").trim() })).filter((x) => x.text);
  const today = new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });

  return (
    <main className={`${book.className} min-h-screen bg-white px-6 py-10 text-[#131f35] print:p-0`}>
      <style>{`@page { size: letter; margin: 0.75in; } @media print { body { background: #fff !important; } }`}</style>
      <div className="mx-auto max-w-2xl">
        <div className="mb-8 flex items-center justify-between print:hidden">
          <a href="/identity" className="text-sm underline">Back to the Driver&apos;s Seat</a>
          <PrintButton />
        </div>
        <div className="flex gap-2">
          {"FORGE".split("").map((k) => (
            <span key={k} className="flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-bold text-white" style={{ background: RULE_COLORS[k], printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>{k}</span>
          ))}
        </div>
        <p className="mt-6 font-book italic text-[20px] text-[#9b5208]">My statement</p>
        {statement
          ? <p className="mt-3 font-book text-[26px] leading-[1.45]">{statement}</p>
          : <p className="mt-3 text-[17px]">Write My statement in the Driver&apos;s Seat first, then come back to print it.</p>}
        {lines.length > 0 && (
          <section className="mt-12 border-t border-[#e6dfd3] pt-8">
            <p className="font-book italic text-[17px] text-[#5f6571]">My five lines</p>
            <ul className="mt-4 space-y-4">
              {lines.map(({ l, text }) => (
                <li key={l.field} className="flex gap-3">
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-bold text-white" style={{ background: RULE_COLORS[l.pillar], printColorAdjust: "exact", WebkitPrintColorAdjust: "exact" }}>{l.pillar}</span>
                  <span className="text-[15px] leading-relaxed"><span className="block text-[12px] uppercase tracking-wide text-[#5f6571]">{l.label}</span>{text}</span>
                </li>
              ))}
            </ul>
          </section>
        )}
        <p className="mt-12 text-[13px] text-[#5f6571]">{u.name}{identity?.role ? `, ${identity.role}` : ""} · {book.name} · {today}</p>
      </div>
    </main>
  );
}
