import type { Json, Outcome, RunResult, WitnessAnswer } from "./types.ts";

/** The value at a dotted path, own properties only; "" is the whole value. */
export function pick(value: Json, field: string): Json | undefined {
  if (field === "") return value;
  let at: Json | undefined = value;
  for (const key of field.split(".")) {
    if (at === null || typeof at !== "object" || !Object.hasOwn(at, key)) return undefined;
    at = (at as { [key: string]: Json })[key];
  }
  return at;
}

export function same(a: Json, b: Json): boolean {
  if (typeof a === "number" && typeof b === "number") return Math.abs(a - b) < 0.005;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object") return a === b;
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const keys = Object.keys(a);
  return (
    keys.length === Object.keys(b).length &&
    keys.every((key) => Object.hasOwn(b, key) && same((a as any)[key], (b as any)[key]))
  );
}

export function decide(answers: WitnessAnswer[], result: RunResult, field: string): Outcome {
  if (answers.length !== 3) throw new Error(`expected 3 witness answers, got ${answers.length}`);
  const values: Json[] = [];
  for (const answer of answers) {
    if (answer.status !== "answer") return "no-rule";
    values.push(answer.value);
  }
  // Every pair: the tolerance in same() is not transitive.
  const [a, b, c] = values as [Json, Json, Json];
  if (!same(a, b) || !same(a, c) || !same(b, c)) return "split";
  if (result.status !== "value") return "differs";
  const real = pick(result.value, field);
  return real !== undefined && same(a, real) ? "match" : "differs";
}

// The runner turns NaN and Infinity into null, so null counts as odd.
const oddValue = (value: Json): boolean =>
  value === null ||
  (typeof value === "number" && !(value >= 0)) ||
  (typeof value === "object" && Object.values(value).some(oddValue));

export function isOdd(result: RunResult, field: string): boolean {
  if (result.status !== "value") return true;
  const real = pick(result.value, field);
  return real === undefined || oddValue(real);
}
