// Runs inside the sandbox started by run-target.ts. Result goes to fd 3, never stdout.
import { writeFileSync } from "node:fs";
import { text } from "node:stream/consumers";
import { pathToFileURL } from "node:url";

let out;
try {
  const [modulePath, fn] = process.argv.slice(2);
  const input = JSON.parse(await text(process.stdin));
  const mod = await import(pathToFileURL(modulePath).href);
  // The second lookup covers CommonJS exports that Node cannot detect by name.
  const target = mod[fn] ?? (mod.default && Object.hasOwn(mod.default, fn) ? mod.default[fn] : undefined);
  if (typeof target !== "function") throw new Error(`${fn} is not an exported function`);
  // JSON.stringify turns NaN and Infinity into null, and returns undefined for undefined.
  out = `{"status":"value","value":${JSON.stringify(await target(input)) ?? "null"}}`;
} catch (error) {
  out = JSON.stringify({ status: "error", message: String(error?.message ?? error) });
}
writeFileSync(3, out);
// The target may have left timers or handles open.
process.exit(0);
