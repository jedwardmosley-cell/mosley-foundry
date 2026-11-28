"use client";
import { useEffect, useState } from "react";

/**
 * A quiet line under a FORGE line box that asks for more than a sentence. It reads the box as they type
 * and says what to add next. No counts, no scores: just the next thing worth writing.
 */
export function WriteMore({ target }: { target: string }) {
  const [words, setWords] = useState<number | null>(null);
  useEffect(() => {
    const el = document.getElementById(target) as HTMLTextAreaElement | null;
    if (!el) return;
    const read = () => setWords(el.value.trim() ? el.value.trim().split(/\s+/).length : 0);
    read();
    el.addEventListener("input", read);
    return () => el.removeEventListener("input", read);
  }, [target]);
  if (words === null) return null;
  const say = words === 0
    ? "Write two or three sentences, as true today: I am, I do. Start with who this person is, then show them on a real day."
    : words < 12
      ? "Keep going. What does this look like on a real day, and who would notice?"
      : words < 18
        ? "Good start. Add one real moment: a time, a place, a person."
        : "That's a line with something in it. Read it out loud. Does it sound like you?";
  return <p aria-live="polite" className="mt-2 text-[13px] text-ink-mute">{say}</p>;
}
