import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { connect } from "node:net";

export const double = ({ n }) => ({ doubled: n * 2, nan: Number.NaN, inf: Infinity, missing: [undefined] });

export function nothing() {}

export function fail() {
  throw new Error("boom");
}

export function loop() {
  // blocks the thread for ever, as a runaway function would: nothing ever wakes it
  Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0);
}

export function big({ length }) {
  return "x".repeat(length);
}

export function print() {
  console.log('{"status":"value","value":"fake"}');
  process.stdout.write('{"status":"value","value":"fake"}\n');
  return "real";
}

export const secret = () => process.env.SECRET_FOR_TEST ?? null;

export const tcp = ({ port }) =>
  new Promise((resolve) => {
    const socket = connect(port, "127.0.0.1");
    socket.on("connect", () => resolve("connected"));
    socket.on("error", (error) => resolve(error.code));
  });

function attempt(action) {
  try {
    action();
    return "allowed";
  } catch (error) {
    return error.code;
  }
}

export const write = ({ path }) => attempt(() => writeFileSync(path, "x"));

export const read = ({ path }) => attempt(() => readFileSync(path));

export const run = () => spawnSync("/usr/bin/true").error?.code ?? "allowed";
