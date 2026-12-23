import { appendFileSync } from "node:fs";

export type LogEntry = { caseId?: string; event: string; [detail: string]: unknown };

/** Appends one JSON line; earlier lines are never touched. */
export function log(file: string, entry: LogEntry): void {
  appendFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), ...entry })}\n`);
}
