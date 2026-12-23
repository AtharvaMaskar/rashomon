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

/** Drops excerpts holding a worked example of this very case: all its inputs and its real result. */
export function dropGiveaways(excerpts: Excerpt[], input: Json, result: RunResult, field: string): Excerpt[] {
  const real = result.status === "value" ? pick(result.value, field) : undefined;
  const wanted = inputNumbers(input);
  if (typeof real !== "number" || wanted.length === 0) return excerpts;
  return excerpts.filter((excerpt) => {
    const present = textNumbers(excerpt.text);
    return ![...wanted, real].every((n) => present.some((p) => same(p, n)));
  });
}
