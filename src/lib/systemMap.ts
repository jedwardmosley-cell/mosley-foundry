import type { MapKind, MapNode } from "@/components/SystemMap";

const ROLE_KIND: Record<string, MapKind> = { ACCOUNTABILITY_PARTNER: "partner", MENTOR: "guide", COACH: "guide", GROUP: "group", MENTEE: "develop", DIRECT_REPORT: "develop" };
const AREA_KIND: Record<string, MapKind> = { LEARNING: "learning", GROUPS: "group", MENTEES: "develop", MENTORING: "guide", ACCOUNTABILITY: "partner" };

/**
 * Everything the client has built around them, as points for the map: routines and learning (what I do)
 * and the council (who guides me, who walks with me, who I develop). Only what is really there shows.
 * `base` is "" on the system page itself and "/road" anywhere else, so each point opens the right place.
 */
export function systemMapNodes(
  items: { id: string; title: string; area: string }[],
  rels: { id: string; name: string; role: string; nextCheckIn: Date | null }[],
  base = "",
  now = new Date(),
): MapNode[] {
  return [
    ...items.map((c) => ({ id: c.id, label: c.title, kind: AREA_KIND[c.area] ?? ("routine" as MapKind), href: `${base}#area-${c.area}` })),
    ...rels.map((r) => ({ id: r.id, label: r.name, kind: ROLE_KIND[r.role] ?? ("partner" as MapKind), href: "/road#people", overdue: !!r.nextCheckIn && r.nextCheckIn < now })),
  ];
}
