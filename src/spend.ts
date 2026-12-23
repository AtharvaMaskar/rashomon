// What the night has paid for, one JSON line per cost, so the limit holds across restarts.
import { appendFileSync, existsSync, readFileSync, renameSync, writeFileSync } from "node:fs";

export type Cost = { source: "claude" | "tirion"; model: string; usd: number };

function checkCost(value: any): Cost {
  const { source, model, usd } = value ?? {};
  if ((source !== "claude" && source !== "tirion") || typeof model !== "string" || !Number.isFinite(usd) || usd < 0) {
    throw new Error("not a cost");
  }
  return { source, model, usd };
}

export function createSpend(file: string, limitUsd: number) {
  let total = 0;
  if (existsSync(file)) {
    const content = readFileSync(file, "utf8");
    const lines = content.split("\n").filter((line) => line !== "");
    const good: string[] = [];
    lines.forEach((line, i) => {
      try {
        total += checkCost(JSON.parse(line)).usd;
        good.push(line);
      } catch {
        if (i !== lines.length - 1) throw new Error(`${file}: line ${i + 1} is not a cost`);
      }
    });
    // A line cut by a crash is removed, or the next cost would be appended onto it.
    const kept = good.map((line) => `${line}\n`).join("");
    if (kept !== content) {
      writeFileSync(`${file}.tmp`, kept);
      renameSync(`${file}.tmp`, file);
    }
  }
  return {
    limitUsd,
    add(cost: Cost): void {
      const checked = checkCost(cost);
      appendFileSync(file, `${JSON.stringify({ at: new Date().toISOString(), ...checked })}\n`);
      total += checked.usd;
    },
    total: () => total,
    canSpend: (reserveUsd: number) => total + reserveUsd < limitUsd,
  };
}
