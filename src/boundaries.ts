import type { TargetFn } from "./targets/hmrc.ts";
import type { Json } from "./types.ts";

export const isObject = (value: unknown): value is { [key: string]: Json } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function getPath(input: Json, path: string): Json | undefined {
  let value: Json | undefined = input;
  for (const key of path.split(".")) {
    value = isObject(value) && Object.hasOwn(value, key) ? value[key] : undefined;
  }
  return value;
}

/** A copy of input with the dotted path set, or removed when value is undefined. */
function withPath(input: { [key: string]: Json }, path: string, value: Json | undefined): { [key: string]: Json } {
  const [key, ...rest] = path.split(".") as [string, ...string[]];
  const copy = { ...input };
  const child = copy[key];
  const next = rest.length ? withPath(isObject(child) ? child : {}, rest.join("."), value) : value;
  // A parent left empty by a removal goes too.
  if (next === undefined || (rest.length && value === undefined && isObject(next) && !Object.keys(next).length)) {
    delete copy[key];
  } else copy[key] = next;
  return copy;
}

export function boundaryInputs(target: TargetFn): Json[] {
  const inputs = new Map<string, Json>();
  for (const [path, param] of Object.entries(target.params)) {
    const values: (Json | undefined)[] =
      param.kind === "number"
        ? [...param.limits.flatMap((limit) => [limit - 1, limit, limit + 1]), 0, -1, 0.005]
        : [...param.values];
    if (param.optional) values.push(undefined);
    for (const value of values) {
      const input = withPath(target.base, path, value);
      inputs.set(JSON.stringify(input), input);
    }
  }
  return [...inputs.values()];
}
