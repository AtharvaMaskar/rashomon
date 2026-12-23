import { pick, same } from "./compare.ts";
import type { Excerpt, Json, RunResult } from "./types.ts";

type Heading = { level: number; title: string; start: number };

const blank = (char: string | undefined) => char === " " || char === "\t";

/** The text without trailing space and closing "#"s, or null if it holds a line break. By hand: a regex backtracks. */
function headingTitle(rest: string): string | null {
  const title = rest.trimEnd();
  if (/[\r\u2028\u2029]/.test(title)) return null;
  let end = title.length;
  while (title[end - 1] === "#") end--;
  // "#"s are closing ones only after a space
  if (end === title.length || !blank(title[end - 1])) return title;
  while (blank(title[end - 1])) end--;
  return title.slice(0, end);
}

// ponytail: only "#" headings; underlined (setext) headings are read as body text.
export function headings(markdown: string): Heading[] {
  const found: Heading[] = [];
  let fence = "";
  let start = 0;
  for (const line of markdown.split("\n")) {
    const marker = /^ {0,3}(`{3,}|~{3,})(.*)/s.exec(line);
    if (fence) {
      if (marker && marker[1]!.startsWith(fence) && marker[2]!.trim() === "") fence = "";
    } else if (marker) {
      fence = marker[1]!;
    } else {
      const heading = /^ {0,3}(#{1,6})[ \t]+/.exec(line);
      const title = heading && headingTitle(line.slice(heading[0].length));
      if (heading && title !== null) found.push({ level: heading[1]!.length, title, start });
    }
    start += line.length + 1;
  }
  return found;
}

/** The heading with exactly this text and everything under it, word for word. */
export function section(markdown: string, title: string): string | undefined {
  const all = headings(markdown);
  const i = all.findIndex((h) => h.title.trim() === title);
  const found = all[i];
  if (!found) return undefined;
  const next = all.slice(i + 1).find((other) => other.level <= found.level);
  return markdown.slice(found.start, next?.start ?? markdown.length).trimEnd();
}

export function loadExcerpts(markdown: string, source: string, fn: string): Excerpt[] {
  const all = headings(markdown);
  const escaped = fn.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  // `fn`, `fn(...)` or `object.fn(...)`, but not `fnOther`.
  const named = new RegExp(`\`(?:[\\w$]+\\.)*${escaped}(?![\\w$.])[^\`]*\``);
  const ranges: { heading: string; start: number; end: number }[] = [];

  const usage = all.find((h) => /^(installation|usage)$/i.test(h.title));
  if (usage) ranges.push({ heading: all[0] === usage ? "Introduction" : all[0]!.title, start: 0, end: usage.start });

  all.forEach((h, i) => {
    if (!named.test(h.title) && !/^formatting and rounding output$/i.test(h.title)) return;
    const next = all.slice(i + 1).find((other) => other.level <= h.level);
    ranges.push({ heading: h.title, start: h.start, end: next?.start ?? markdown.length });
  });

  return ranges
    .filter((r, i) => !ranges.some((o, j) => j !== i && o.start <= r.start && o.end >= r.end && (o.end - o.start > r.end - r.start || j < i)))
    .map((r) => ({ source, heading: r.heading, text: markdown.slice(r.start, r.end).trimEnd() }))
    .filter((e) => e.text !== "");
}

const inputNumbers = (value: Json): number[] => {
  if (typeof value === "number") return [value];
  return value !== null && typeof value === "object" ? Object.values(value).flatMap(inputNumbers) : [];
};

function textNumbers(text: string): number[] {
  const plain = text
    .replace(/\p{Sc}/gu, "")
    .replace(/(?<=\d)[,_](?=\d{3}(?!\d))/g, "")
    .replace(/\u2212/g, "-");
  // A "-" straight after a digit or letter is a range or a name, not a minus sign.
  return (plain.match(/(?:(?<![\w.])-)?\d+(?:\.\d+)?/g) ?? []).map(Number);
}

type Block = { from: number; to: number; fence: number | null };

/** A paragraph, table, list, or a group of lines between blank lines inside a code fence. */
function blocks(lines: string[]) {
  const found: Block[] = [];
  /** The opening line of the fence that each line starts in, and of the one it ends in. */
  const before: (number | null)[] = [];
  const after: (number | null)[] = [];
  let open: number | null = null;
  let marker = "";
  let block: Block | null = null;
  lines.forEach((line, i) => {
    before.push(open);
    const fence = /^ {0,3}(`{3,}|~{3,})(.*)/s.exec(line);
    const closes = open !== null && fence !== null && fence[1]!.startsWith(marker) && fence[2]!.trim() === "";
    const opens = open === null && fence !== null;
    if (opens) [open, marker] = [i, fence![1]!];
    else if (closes) open = null;
    after.push(open);
    if (opens || closes || line.trim() === "") block = null;
    else if (block) block.to = i;
    else found.push((block = { from: i, to: i, fence: open }));
  });
  // a list with blank lines between its items is still one list
  const item = /^ {0,3}([-*+]|\d+[.)])\s/;
  const merged: Block[] = [];
  for (const next of found) {
    const last = merged.at(-1);
    const sameList =
      last && last.fence === null && next.fence === null && item.test(lines[last.from]!) &&
      (item.test(lines[next.from]!) || /^\s{2}/.test(lines[next.from]!)) &&
      lines.slice(last.to + 1, next.from).every((line) => line.trim() === "");
    if (sameList) last.to = next.to;
    else merged.push({ ...next });
  }
  return { blocks: merged, before, after };
}

/** The excerpt without the blocks that hold every wanted number, or, in code, the last one: the real result; what is left, word for word, in runs. */
function cut(excerpt: Excerpt, wanted: number[]): Excerpt[] {
  const lines = excerpt.text.split("\n");
  const { blocks: all, before, after } = blocks(lines);
  const text = (b: Block) => lines.slice(b.from, b.to + 1).join("\n");
  const holds = (...some: Block[]) => {
    const present = textNumbers(some.map(text).join("\n"));
    return wanted.every((n) => present.some((p) => same(p, n)));
  };
  const alone = all.map((b) => holds(b));
  const gone = new Set(all.filter((_b, i) => alone[i]));
  all.forEach((b, i) => {
    const next = all[i + 1];
    if (next && b.fence !== null && next.fence === b.fence && !alone[i] && !alone[i + 1] && holds(b, next)) {
      gone.add(b).add(next);
    }
  });
  // a later worked example may carry this case's result on as one of its inputs
  const answer = wanted.at(-1)!;
  if (answer !== 0) {
    for (const b of all) if (b.fence !== null && textNumbers(text(b)).some((n) => same(n, answer))) gone.add(b);
  }
  if (!gone.size) return [excerpt];

  const removed = new Set([...gone].flatMap((b) => Array.from({ length: b.to - b.from + 1 }, (_v, i) => b.from + i)));
  const kept: Excerpt[] = [];
  // each run of lines between two removed ones
  const cuts = [-1, ...[...removed].sort((x, y) => x - y), lines.length];
  for (const [i, end] of cuts.slice(1).entries()) {
    let [a, b] = [cuts[i]! + 1, end - 1];
    // no empty fence: leave out a closing line at the start and an opening line at the end
    while (a <= b && (lines[a]!.trim() === "" || (before[a] !== null && after[a] === null))) a++;
    while (b >= a && (lines[b]!.trim() === "" || (before[b] === null && after[b] !== null))) b--;
    if (a > b) continue;
    const run = lines.slice(a, b + 1);
    if (before[a] !== null) run.unshift(lines[before[a]!]!);
    if (after[b] !== null) run.push(/(`{3,}|~{3,})/.exec(lines[after[b]!]!)![1]!);
    kept.push({ ...excerpt, text: run.join("\n").trimEnd() });
  }
  return kept;
}

/**
 * Takes out a worked example of this very case: a block holding all its input numbers and its real result,
 * or two neighbouring blocks inside one code fence that do together.
 * ponytail: an example spread over several prose paragraphs gets through.
 */
export function dropGiveaways(excerpts: Excerpt[], input: Json, result: RunResult, field: string): Excerpt[] {
  const real = result.status === "value" ? pick(result.value, field) : undefined;
  const wanted = inputNumbers(input);
  if (typeof real !== "number" || wanted.length === 0) return excerpts;
  return excerpts.flatMap((excerpt) => cut(excerpt, [...wanted, real]));
}
