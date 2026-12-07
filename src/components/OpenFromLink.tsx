"use client";
import { useEffect } from "react";

/**
 * Folded parts stay folded until tapped. When a link points at one (like /identity#o), open it and every
 * fold around it, then bring it into view.
 */
export function OpenFromLink() {
  useEffect(() => {
    const open = () => {
      const id = decodeURIComponent(location.hash.slice(1));
      const el = id ? document.getElementById(id) : null;
      if (!el) return;
      for (let d: Element | null = el; d; d = d.parentElement) if (d instanceof HTMLDetailsElement) d.open = true;
      el.scrollIntoView({ block: "start" });
    };
    open();
    window.addEventListener("hashchange", open);
    return () => window.removeEventListener("hashchange", open);
  }, []);
  return null;
}
