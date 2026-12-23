// Runs are the *.json files of one fixed folder, so no program takes a file path from its command line.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** The crew is checked out at <project>/.night/crew; any other checkout keeps its runs inside itself. */
export function nightDir(repo: string): string {
  const parent = dirname(repo);
  return basename(parent) === ".night" ? parent : join(repo, ".night");
}

export const NIGHT_DIR = nightDir(dirname(dirname(fileURLToPath(import.meta.url))));

/** The run's name as the folder lists it, and its config, not yet checked. */
export function loadRun(name: string | undefined, dir = NIGHT_DIR): { name: string; config: unknown } {
  const files = existsSync(dir) ? readdirSync(dir).filter((file) => file.endsWith(".json")) : [];
  const file = files.find((entry) => entry === `${name}.json`);
  if (!file) {
    const known = files.map((entry) => entry.slice(0, -".json".length)).join(", ");
    throw new Error(`unknown run; known runs in ${dir}: ${known || "(none)"}`);
  }
  return { name: file.slice(0, -".json".length), config: JSON.parse(readFileSync(join(dir, file), "utf8")) };
}
