import { spawn } from "node:child_process";

export type ExecOptions = {
  cwd: string;
  env: Record<string, string | undefined>;
  timeoutMs: number;
  input?: string;
  onSpawn?: (pid: number) => void;
};
export type ExecResult = { code: number | null; stdout: string; stderr: string; timedOut: boolean };
export type Exec = (command: string, args: string[], options: ExecOptions) => Promise<ExecResult>;

const LIMIT = 5 * 1024 * 1024;

export const exec: Exec = (command, args, { cwd, env, timeoutMs, input, onSpawn }) =>
  new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd, env, detached: true });
    const capture = (stream: NodeJS.ReadableStream) => {
      const chunks: Buffer[] = [];
      let size = 0;
      stream.on("data", (chunk: Buffer) => {
        const part = chunk.subarray(0, LIMIT - size);
        size += part.length;
        if (part.length) chunks.push(part);
      });
      return () => Buffer.concat(chunks).toString("utf8");
    };
    const stdout = capture(child.stdout);
    const stderr = capture(child.stderr);
    const killGroup = () => {
      try {
        if (child.pid) process.kill(-child.pid, "SIGKILL");
      } catch {
        // the group has already gone
      }
    };
    let timedOut = false;
    const timer = setTimeout(() => {
      timedOut = true;
      killGroup();
      // a descendant that left the group could otherwise hold the pipes open
      child.stdout.destroy();
      child.stderr.destroy();
    }, timeoutMs);

    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      resolve({ code, stdout: stdout(), stderr: stderr(), timedOut });
    });
    // a child that exits without reading its input is not an error
    child.stdin.on("error", () => {});
    child.stdin.end(input);
    if (child.pid && onSpawn) {
      try {
        onSpawn(child.pid);
      } catch (error) {
        killGroup();
        reject(error);
      }
    }
  });
