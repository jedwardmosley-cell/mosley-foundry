"use client";
import { useEffect } from "react";

/**
 * Opens a folded section when the page is opened at its address, so a link lands on it open.
 * With a hash and target, /settings#book opens the section with id target. With neither, it opens
 * whatever folded section the address points at, like /guide#client-dashboard.
 */
export function OpenOnHash({ hash, target }: { hash?: string; target?: string }) {
  useEffect(() => {
    const h = window.location.hash.slice(1);
    if (!h || (hash && h !== hash)) return;
    const d = document.getElementById(target ?? decodeURIComponent(h));
    if (d instanceof HTMLDetailsElement) { d.open = true; d.scrollIntoView({ block: "start" }); }
  }, [hash, target]);
  return null;
}
