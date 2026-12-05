"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

export function NavLink({ href, children, variant }: { href: string; children: ReactNode; variant: "side" | "tab" }) {
  const path = usePathname();
  // A tab can point at a part of a page ("/road#people"). The tab lights up for that page.
  // In the side list the page's own entry lights up instead, so two entries never light at once.
  const page = variant === "tab" ? href.split("#")[0] : href;
  const active = path === page || (page !== "/coach" && page !== "/admin" && path.startsWith(page + "/"));
  if (variant === "tab") {
    return (
      <Link href={href} aria-current={active ? "page" : undefined}
        className={`my-1 min-h-11 flex-auto flex flex-col items-center justify-center rounded-full px-1.5 py-3 text-[12px] max-[359px]:px-0.5 max-[359px]:text-[11px] whitespace-nowrap font-medium transition ${active ? "bg-navy/10 text-heading" : "text-ink-mute"}`}>
        {children}
      </Link>
    );
  }
  return (
    <Link href={href} aria-current={active ? "page" : undefined}
      className={`block rounded-xl px-3 py-2 text-[14px] transition ${active ? "bg-card text-heading font-medium shadow-[0_1px_2px_rgb(0_0_0/0.05),0_6px_16px_-10px_rgb(0_0_0/0.25)]" : "text-ink-soft hover:text-ink hover:bg-ink/[0.04]"}`}>
      {children}
    </Link>
  );
}
