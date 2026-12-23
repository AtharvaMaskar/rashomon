import { createHash } from "node:crypto";
import type { Case, Json } from "./types.ts";

function canonical(value: Json): string {
  if (value === null || typeof value !== "object") return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  const entries = Object.keys(value)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical(value[key]!)}`);
  return `{${entries.join(",")}}`;
}

export function caseId({ targetCommit, fn, input, field }: Omit<Case, "id">): string {
  return createHash("sha256")
    .update(canonical({ targetCommit, fn, input, field }))
    .digest("hex")
    .slice(0, 12);
}
