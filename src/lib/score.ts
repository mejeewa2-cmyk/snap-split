export type Zone = "A" | "C" | "D" | "M" | "NS";
export type Power = "minor" | "major";
export type Phase = "idle" | "armed" | "running" | "pause" | "review";
export type EventKind = "shot" | "mark";

export interface SplitEvent {
  type: EventKind;
  t: number;
}

export interface DrillRep {
  shots: number[];
  duration: number;
}

export interface Session {
  id: number;
  when: string;
  shooter: string;
  power: Power;
  hits: Zone[];
  points: number;
  hitFactor: number;
  events: SplitEvent[];
  duration: number;
  drill?: string;
  reps?: DrillRep[];
  span?: number;
}

export const ZONE_POINTS: Record<Power, Record<Zone, number>> = {
  minor: { A: 5, C: 3, D: 1, M: -10, NS: -10 },
  major: { A: 5, C: 4, D: 2, M: -10, NS: -10 },
};

export function tally(hits: Zone[]) {
  const counts: Record<Zone, number> = { A: 0, C: 0, D: 0, M: 0, NS: 0 };
  for (const hit of hits) counts[hit] += 1;
  return counts;
}

export function countsToHits(counts: Record<Zone, number>): Zone[] {
  const hits: Zone[] = [];
  const zones: Zone[] = ["A", "C", "D", "M", "NS"];
  for (const zone of zones) {
    for (let i = 0; i < counts[zone]; i++) hits.push(zone);
  }
  return hits;
}

export function pointsOf(hits: Zone[], power: Power) {
  const table = ZONE_POINTS[power];
  return hits.reduce((sum, zone) => sum + table[zone], 0);
}

export function hitFactor(points: number, seconds: number) {
  if (seconds <= 0) return 0;
  return points / seconds;
}

export function formatTime(seconds: number) {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const rest = safe - minutes * 60;
  if (minutes > 0) return `${minutes}:${rest.toFixed(2).padStart(5, "0")}`;
  return rest.toFixed(2);
}
