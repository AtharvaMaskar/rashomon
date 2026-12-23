// Which regions of each target's input space have been tried, as plain JSON.
import { getPath } from "./boundaries.ts";
import type { TargetFn } from "./targets/hmrc.ts";
import type { Json } from "./types.ts";

export const ANGLES = ["money", "time", "people", "order"] as const;
export type Angle = (typeof ANGLES)[number];
const MAX_DRY = 5;

export type Square = { targetId: string; angle: Angle };
export type MapState = {
  targetIds: string[];
  teams: Record<string, Square & { dry: number }>;
  /** Keyed by `${targetId}|${angle}`. */
  squares: Record<string, { tries: number; keys: string[] }>;
  history: (Square & { team: string; key: string | null; at: string | number; isNew: boolean })[];
};

export function regionKey(target: TargetFn, input: Json): string {
  const parts = Object.entries(target.params).map(([path, param]) => {
    const value = getPath(input, path);
    if (value === undefined) return null;
    if (param.kind === "choice" || typeof value !== "number") return value;
    const pennies = value * 100;
    return [
      ...param.limits.map((limit) => Math.sign(value - limit)),
      Math.sign(value),
      Math.abs(pennies - Math.round(pennies)) < 1e-6 ? "whole" : "fraction",
    ];
  });
  return JSON.stringify([target.id, ...parts]);
}

const name = ({ targetId, angle }: Square) => `${targetId}|${angle}`;
const allSquares = (targetIds: string[]): Square[] =>
  targetIds.flatMap((targetId) => ANGLES.map((angle) => ({ targetId, angle })));

export function newMap(teams: string[], targets: TargetFn[]): MapState {
  const targetIds = targets.map((target) => target.id);
  const squares = allSquares(targetIds);
  const held = new Set<string>();
  const state: MapState = { targetIds, teams: {}, squares: {}, history: [] };
  teams.forEach((team, i) => {
    const wanted = { targetId: targetIds[i % targetIds.length]!, angle: ANGLES[i % ANGLES.length]! };
    // ponytail: more teams than squares share squares.
    const square = held.has(name(wanted)) ? (squares.find((s) => !held.has(name(s))) ?? wanted) : wanted;
    held.add(name(square));
    state.teams[team] = { ...square, dry: 0 };
  });
  return state;
}

/** The least tried square no other team holds, other than the team's own. Stays when there is none. */
export function nextSquare(state: MapState, team: string): Square {
  const holder = state.teams[team];
  if (!holder) throw new Error(`unknown team: ${team}`);
  const others = Object.entries(state.teams).flatMap(([other, square]) => (other === team ? [] : [square]));
  const held = new Set([holder, ...others].map(name));
  const busy = new Set(others.map((s) => s.targetId));
  const tries = (s: Square) => state.squares[name(s)]?.tries ?? 0;
  const ofFunction = (targetId: string) => ANGLES.reduce((sum, angle) => sum + tries({ targetId, angle }), 0);
  // The sort is stable, so remaining ties keep the order of targets then angles.
  const best = allSquares(state.targetIds)
    .filter((s) => !held.has(name(s)))
    .sort(
      (a, b) =>
        tries(a) - tries(b) ||
        ofFunction(a.targetId) - ofFunction(b.targetId) ||
        Number(busy.has(a.targetId)) - Number(busy.has(b.targetId)),
    )[0];
  const { targetId, angle } = best ?? holder;
  return { targetId, angle };
}

export function moveTeam(state: MapState, team: string, { targetId, angle }: Square): MapState {
  const next = structuredClone(state);
  if (!next.teams[team]) throw new Error(`unknown team: ${team}`);
  next.teams[team] = { targetId, angle, dry: 0 };
  return next;
}

export function record(
  state: MapState,
  { team, targetId, angle, key, at }: Square & { team: string; key: string | null; at: string | number },
): { state: MapState; isNew: boolean; moved?: { from: Square; to: Square; reason: string } } {
  const next = structuredClone(state);
  const holder = next.teams[team];
  if (!holder) throw new Error(`unknown team: ${team}`);

  const isNew = key !== null && !Object.values(next.squares).some((square) => square.keys.includes(key));
  const square = (next.squares[name({ targetId, angle })] ??= { tries: 0, keys: [] });
  square.tries++;
  if (isNew) square.keys.push(key);
  holder.dry = isNew ? 0 : holder.dry + 1;
  next.history.push({ team, targetId, angle, key, at, isNew });
  if (holder.dry < MAX_DRY) return { state: next, isNew };

  const from = { targetId: holder.targetId, angle: holder.angle };
  const held = new Set(Object.values(next.teams).map(name));
  const tries = (s: Square) => next.squares[name(s)]?.tries ?? 0;
  // The sort is stable, so ties keep the order of targets then angles.
  const to = allSquares(next.targetIds)
    .filter((s) => !held.has(name(s)))
    .sort((a, b) => tries(a) - tries(b))[0];
  if (!to) return { state: next, isNew };
  next.teams[team] = { ...to, dry: 0 };
  return { state: next, isNew, moved: { from, to, reason: `${MAX_DRY} tries in a row found nothing new` } };
}

export function coverage(state: MapState): (Square & { tries: number; keys: number })[] {
  return allSquares(state.targetIds).map((s) => ({
    ...s,
    tries: state.squares[name(s)]?.tries ?? 0,
    keys: state.squares[name(s)]?.keys.length ?? 0,
  }));
}
