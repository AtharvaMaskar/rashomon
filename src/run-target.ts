import { spawn } from "node:child_process";
import { existsSync, realpathSync } from "node:fs";
import { userInfo } from "node:os";
import { dirname, join, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type { Json, RunResult } from "./types.ts";

const MAX_OUTPUT = 1024 * 1024;

// Later rules win. Metadata stays readable because Node stats every parent folder to resolve a path.
// No new processes or Mach services, so the target cannot ask another program (such as the keychain) for help.
// ponytail: only the home folder is hidden; files elsewhere on the disk stay readable.
const PROFILE = `(version 1)
(allow default)
(deny network*)
(deny file-write*)
(deny mach-lookup)
(deny process-fork)
(deny process-exec*)
(allow process-exec* (literal (param "NODE")))
(deny signal)
(allow signal (target self))
(deny file-read* (subpath (param "HOME")))
(allow file-read-metadata)
(allow file-read* (subpath (param "PKG")) (subpath (param "SRC")) (literal (param "NODE")))`;

// ponytail: the package folder is the nearest one with a package.json; dependencies hoisted above it are unreadable under home.
function packageFolder(modulePath: string, home: string): string {
  let dir = dirname(modulePath);
  while (!existsSync(join(dir, "package.json")) && dir !== dirname(dir)) dir = dirname(dir);
  if (!existsSync(join(dir, "package.json"))) dir = dirname(modulePath);
  // Never open up the whole home folder: fall back to the module file alone.
  const coversHome = `${home}${sep}`.startsWith(dir.endsWith(sep) ? dir : `${dir}${sep}`);
  return coversHome ? modulePath : dir;
}

function parseResult(raw: string): RunResult | undefined {
  try {
    const data = JSON.parse(raw);
    if (data?.status === "value" && "value" in data) return { status: "value", value: data.value };
    if (data?.status === "error" && typeof data.message === "string") return { status: "error", message: data.message };
  } catch {
    // Not JSON: treated as no answer.
  }
  return undefined;
}

/**
 * Runs one export of a built JavaScript module under sandbox-exec (macOS only). Never throws for anything the target does.
 * The target shares the process that writes the result, so it can forge its own result, but nothing more.
 */
export async function runTarget({
  modulePath,
  fn,
  input,
  timeoutMs = 5000,
}: {
  modulePath: string;
  fn: string;
  input: Json;
  timeoutMs?: number;
}): Promise<RunResult> {
  try {
    const real = realpathSync.native;
    const target = real(modulePath);
    const home = real(userInfo().homedir);
    const src = real(dirname(fileURLToPath(import.meta.url)));
    const node = real(process.execPath);
    const pkg = packageFolder(target, home);
    const params = { HOME: home, PKG: pkg, SRC: src, NODE: node };
    const args = [
      ...Object.entries(params).flatMap(([key, value]) => ["-D", `${key}=${value}`]),
      ...["-p", PROFILE, node, join(src, "run-target-child.mjs"), target, fn],
    ];

    return await new Promise<RunResult>((resolve) => {
      const child = spawn("/usr/bin/sandbox-exec", args, {
        env: {},
        cwd: dirname(target),
        stdio: ["pipe", "ignore", "pipe", "pipe"],
      });
      const chunks: Buffer[] = [];
      let size = 0;
      let stderr = "";
      let killed: RunResult | undefined;
      const kill = (result: RunResult) => {
        killed ??= result;
        child.kill("SIGKILL");
      };
      const timer = setTimeout(() => kill({ status: "timeout" }), timeoutMs);
      const finish = (result: RunResult) => {
        clearTimeout(timer);
        resolve(result);
      };

      child.stderr!.on("data", (chunk: Buffer) => {
        if (stderr.length < 2000) stderr = (stderr + chunk.toString()).slice(0, 2000);
      });
      child.stdio[3]!.on("data", (chunk: Buffer) => {
        size += chunk.length;
        if (size > MAX_OUTPUT) kill({ status: "error", message: "result is larger than 1 MB" });
        else chunks.push(chunk);
      });
      child.on("error", (error) => finish({ status: "error", message: error.message }));
      child.on("close", (code, signal) => {
        finish(
          killed ??
            parseResult(Buffer.concat(chunks).toString()) ?? {
              status: "error",
              message: `target process ended without a result (${signal ?? `exit ${code}`}) ${stderr}`.trim(),
            },
        );
      });
      // The child may die before reading its input.
      child.stdin!.on("error", () => {});
      child.stdin!.end(JSON.stringify(input));
    });
  } catch (error) {
    return { status: "error", message: error instanceof Error ? error.message : String(error) };
  }
}
