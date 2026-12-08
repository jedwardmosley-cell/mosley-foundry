"use client";
import { useEffect, useRef, useState, Children } from "react";
import { useFormStatus } from "react-dom";
import type { ReactNode } from "react";
import { SAVED_WORDS } from "@/content/saved";

/** The words on the button, to tell a save from any other action. */
const labelOf = (children: ReactNode) => Children.toArray(children).filter((c) => typeof c === "string" || typeof c === "number").join("").trim();

/**
 * The app's submit button. While the action runs it says "Saving...". If the screen is still here when it
 * finishes, it says "Saved" (or "Done") for a moment, so the person knows it went through and doesn't tap again.
 * Actions that move to another screen never show it: the new screen is the answer.
 */
export function Submit({ children, className = "btn-primary", name, value, formAction }: { children: ReactNode; className?: string; name?: string; value?: string; formAction?: (fd: FormData) => void | Promise<void> }) {
  const { pending } = useFormStatus();
  const was = useRef(false);
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    if (pending) { was.current = true; return; }
    if (!was.current) return;
    was.current = false;
    setConfirmed(true);
    const t = setTimeout(() => setConfirmed(false), 2500);
    return () => clearTimeout(t);
  }, [pending]);
  const after = /^(save|update)\b/i.test(labelOf(children)) ? SAVED_WORDS.saved : SAVED_WORDS.done;
  return (
    <button type="submit" className={className} disabled={pending} name={name} value={value} formAction={formAction}>
      {pending ? "Saving..." : confirmed ? (
        <span role="status" className="inline-flex items-center gap-1.5">
          <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M3 8.5l3.2 3.2L13 4.8" /></svg>
          {after}
        </span>
      ) : children}
    </button>
  );
}
