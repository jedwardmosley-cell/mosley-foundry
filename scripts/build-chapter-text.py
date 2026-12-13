#!/usr/bin/env python3
"""Build chapter-text.json: what Chapter by chapter opens in the app for people who unlock it.

Usage:
  python3 -I scripts/build-chapter-text.py <manuscript.txt> <chapter-text.json>

<manuscript.txt> is a plain-text export of the Both Hands on the Wheel manuscript, one paragraph per line.

For book chapters 1 to 8 it keeps, at the author's request:
  - the opening principle (the paragraphs before the first *** break)
  - the four lessons in full
Refuel, Reflect and the Road Test are already in pack.json. The Ed and Jay story (between the
*** breaks) is left out, and so is Mile Markers. A lesson paragraph that refers back to the story
by name is left out too, since the reader hasn't seen the story.

The output is the book's text: it is proprietary and never committed. Upload it at /setup.
"""
import json
import re
import sys

TITLES = ["THE DRIVER'S SEAT", "THE VEHICLE CONTROLS", "THE DASHBOARD", "THE CENTER CONSOLE",
          "WHEEL ALIGNMENT", "VEHICLE TYPE", "THE WINDSHIELD", "THE MIRRORS"]
END = "THE RULES OF THE ROAD"
STORY = re.compile(r"\b(Jay|Ed|Edward)\b")


def clean(s: str) -> str:
    s = s.replace("\\*", "*").replace("\\_", "_")
    s = re.sub(r"(\d)\s*–\s*(\d)", r"\1 to \2", s)
    s = re.sub(r"\s+—\s+", ", ", s).replace("—", ", ").replace("–", "-")
    s = s.replace(" , ", ", ").replace(",,", ",")
    return re.sub(r"\s+", " ", s).strip()


def build(text: str) -> dict:
    L = [l.strip() for l in text.splitlines()]
    starts = [L.index(t) for t in TITLES] + [L.index(END)]
    chapters = []
    for n, title in enumerate(TITLES):
        body = [l for l in L[starts[n] + 1:starts[n + 1]] if l]
        # body[0] is the theme line under the title; the opening runs to the first *** break.
        brk = body.index("***")
        opening = [clean(l) for l in body[1:brk]]
        lessons, cur = [], None
        for l in body[brk:]:
            m = re.match(r"^Lesson \d: (.+)$", l)
            if m:
                cur = {"title": clean(l), "paragraphs": []}
                lessons.append(cur)
                continue
            if l in ("Mile Markers", "Refuel", "Reflect", "Road Test"):
                cur = None
                continue
            if cur is not None and l != "***" and not STORY.search(l):
                cur["paragraphs"].append(clean(l))
        if len(lessons) != 4 or not opening:
            raise SystemExit(f"{title}: expected an opening and 4 lessons, found {len(opening)} opening paragraphs and {len(lessons)} lessons")
        chapters.append({"number": n + 1, "opening": opening, "lessons": lessons})
    return {"kind": "chapter-text", "chapters": chapters}


if __name__ == "__main__":
    src, out = sys.argv[1], sys.argv[2]
    data = build(open(src, encoding="utf-8").read())
    with open(out, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False, indent=1)
    for c in data["chapters"]:
        print(f"Chapter {c['number']}: {len(c['opening'])} opening paragraphs, " + ", ".join(f"{len(x['paragraphs'])}" for x in c["lessons"]) + " lesson paragraphs")
