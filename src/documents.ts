// A project's own functions and rule documents, named in the run's settings.
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, renameSync, statSync, writeFileSync } from "node:fs";
import { isAbsolute, join, normalize, sep } from "node:path";
import { isObject } from "./boundaries.ts";
import { loadGoogleDoc } from "./google-docs.ts";
import { headings } from "./rules.ts";
import { NIGHT_DIR } from "./runs.ts";
import { checkSuggestion } from "./scout.ts";
import type { TargetFn } from "./targets/hmrc.ts";
import type { Excerpt } from "./types.ts";

/** `about` holds the words that mark the rule sections of this function. */
export type CustomFn = TargetFn & { about: string[] };
/** Either `link` or `file`. The most important document comes first. */
export type DocumentSetting = { name: string; link?: string; file?: string };
export type UsedDocument = { name: string; link: string; fetched: string; sha256: string };
/** An excerpt whose number gives its priority; the witness request says so. */
export type RankedExcerpt = Excerpt & { ranked: true };

const MAX_FILE = 2 * 1024 * 1024;
const MAX_CHARS = 20_000;

const filled = (value: unknown): value is string => typeof value === "string" && value.trim() !== "";
const oneLine = (value: unknown): value is string => filled(value) && !/[\x00-\x1f\u2028\u2029]/.test(value);

function onlyKeys(value: object, known: string[], where: string): void {
  const extra = Object.keys(value).find((key) => !known.includes(key));
  if (extra !== undefined) throw new Error(`config: ${where}: unknown field ${extra}`);
}

function checkParam(param: unknown, where: string): void {
  if (!isObject(param)) throw new Error(`config: ${where} must be an object`);
  if (param.optional !== undefined && typeof param.optional !== "boolean") {
    throw new Error(`config: ${where}.optional must be true or false`);
  }
  if (param.kind === "number") {
    onlyKeys(param, ["kind", "limits", "optional"], where);
    if (!Array.isArray(param.limits) || !param.limits.every((n) => Number.isFinite(n))) {
      throw new Error(`config: ${where}.limits must be a list of numbers`);
    }
  } else if (param.kind === "choice") {
    onlyKeys(param, ["kind", "values", "optional"], where);
    const plain = (v: unknown) => typeof v === "string" || typeof v === "boolean" || Number.isFinite(v);
    if (!Array.isArray(param.values) || !param.values.length || !param.values.every(plain)) {
      throw new Error(`config: ${where}.values must be a non-empty list of strings, numbers or booleans`);
    }
  } else throw new Error(`config: ${where}.kind must be "number" or "choice"`);
}

function checkFunction(entry: unknown, index: number, ids: Set<string>): void {
  let where = `functions[${index}]`;
  if (!isObject(entry)) throw new Error(`config: ${where} must be an object`);
  if (oneLine(entry.id)) where += ` (${entry.id})`;
  const fail = (field: string, what: string): never => {
    throw new Error(`config: ${where}: ${field} ${what}`);
  };
  onlyKeys(entry, ["id", "fn", "signature", "sourceFile", "field", "params", "base", "about"], where);
  const { id, fn, signature, sourceFile, field, params, base, about } = entry;
  if (!oneLine(id)) fail("id", "must be a non-empty line of text");
  if (ids.has(id as string)) fail("id", "is used twice");
  ids.add(id as string);
  if (typeof fn !== "string" || !/^[A-Za-z_$][\w$]*$/.test(fn)) fail("fn", "must be a function name");
  if (!filled(signature)) fail("signature", "must be a non-empty string");
  // ponytail: checked by its text only; a symbolic link inside the folder is followed.
  const path = filled(sourceFile) ? normalize(sourceFile) : "";
  if (!path || isAbsolute(path) || path === "." || path === ".." || path.startsWith(`..${sep}`)) {
    fail("sourceFile", "must be a file path inside the target folder");
  }
  if (typeof field !== "string") fail("field", 'must be a string ("" for the whole result)');
  if (!isObject(params)) fail("params", "must be an object");
  for (const [name, param] of Object.entries(params as object)) {
    if (name.split(".").some((key) => ["", "__proto__", "constructor", "prototype"].includes(key))) {
      fail(`params.${name}`, "is not a usable name");
    }
    checkParam(param, `${where}: params.${name}`);
  }
  if (!isObject(base)) fail("base", "must be an object");
  const checked = checkSuggestion(entry as unknown as TargetFn, base);
  if (!checked.ok) fail("base", `does not fit params: ${checked.reason}`);
  if (!Array.isArray(about) || !about.length || !about.every(oneLine)) {
    fail("about", "must be a non-empty list of words or short phrases");
  }
}

/** Throws, naming the entry and the field. */
export function checkSettings(functions: unknown, documents: unknown): void {
  if (functions === undefined || documents === undefined) {
    throw new Error("config: functions and documents must be given together");
  }
  if (!Array.isArray(functions) || !functions.length) throw new Error("config: functions must be a non-empty list");
  if (!Array.isArray(documents) || !documents.length) throw new Error("config: documents must be a non-empty list");
  const ids = new Set<string>();
  functions.forEach((entry, i) => checkFunction(entry, i, ids));
  documents.forEach((entry: unknown, i) => {
    let where = `documents[${i}]`;
    if (!isObject(entry)) throw new Error(`config: ${where} must be an object`);
    if (!oneLine(entry.name)) throw new Error(`config: ${where}: name must be a non-empty line of text`);
    where += ` (${entry.name})`;
    onlyKeys(entry, ["name", "link", "file"], where);
    const { link, file } = entry;
    if ((link === undefined) === (file === undefined)) throw new Error(`config: ${where}: give either link or file`);
    if (link !== undefined && !oneLine(link)) throw new Error(`config: ${where}: link must be a non-empty string`);
    if (file !== undefined && !(oneLine(file) && /^(?!\.)[^/\\]+\.(md|txt)$/i.test(file))) {
      throw new Error(`config: ${where}: file must be a .md or .txt file name without a path`);
    }
  });
}

type Loaded = UsedDocument & { text: string };

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

function readFile(dir: string, name: string): string {
  const path = join(dir, name);
  if (!existsSync(path)) throw new Error(`there is no file ${name} in ${dir}`);
  if (statSync(path).size > MAX_FILE) throw new Error("the document is larger than 2 MB");
  return new TextDecoder("utf-8", { fatal: true }).decode(readFileSync(path));
}

/** The copy saved when the run started, or nothing when it is missing, changed or of another source. */
function savedCopy(path: string, name: string, origin: string): Loaded | undefined {
  if (!existsSync(path)) return undefined;
  const saved = readFileSync(path, "utf8");
  const end = saved.indexOf("\n---\n");
  const head = /^name: (.*)\n((?:link|file): (.*))\nfetched: (\S+)\nsha256: ([0-9a-f]{64})$/.exec(saved.slice(0, end));
  const text = saved.slice(end + 5);
  if (end < 0 || !head || head[1] !== name || head[2] !== origin || head[5] !== sha256(text)) return undefined;
  return { name, link: head[3]!, fetched: head[4]!, sha256: head[5]!, text };
}

export type LoadOptions = {
  stateDir: string;
  /** A restarted run reads only its saved copies. */
  restarted: boolean;
  documentsDir?: string;
  fetch?: typeof globalThis.fetch;
  /** Told when sections of a function do not fit. */
  onLeftOut?: (fn: string, sections: number) => void;
};

async function readDocuments(
  settings: DocumentSetting[],
  { stateDir, restarted, documentsDir = join(NIGHT_DIR, "documents"), fetch }: LoadOptions,
): Promise<Loaded[]> {
  const folder = join(stateDir, "documents");
  mkdirSync(folder, { recursive: true });
  const loaded: Loaded[] = [];
  for (const [i, { name, link, file }] of settings.entries()) {
    const safe = name.replace(/[^A-Za-z0-9]+/g, "-").slice(0, 60);
    const path = join(folder, `${i + 1}-${safe}.md`);
    const origin = link === undefined ? `file: ${file}` : `link: ${link}`;
    try {
      let document: Loaded | undefined;
      if (restarted) {
        document = savedCopy(path, name, origin);
        if (!document) {
          throw new Error("the copy saved when the run started is missing or changed, or the settings changed; use a new stateDir");
        }
      } else {
        const text = link === undefined ? readFile(documentsDir, file!) : (await loadGoogleDoc(link, { fetch })).markdown;
        if (!text.trim()) throw new Error("the document is empty");
        const fetched = new Date().toISOString();
        document = { name, link: link ?? file!, fetched, sha256: sha256(text), text };
        const head = `name: ${name}\n${origin}\nfetched: ${fetched}\nsha256: ${document.sha256}`;
        writeFileSync(`${path}.tmp`, `${head}\n---\n${text}`);
        renameSync(`${path}.tmp`, path);
      }
      loaded.push(document);
    } catch (error) {
      const reason = error instanceof Error ? error.message : String(error);
      throw Object.assign(new Error(`document "${name}": ${reason}`), { name: "DocumentError" });
    }
  }
  return loaded;
}

// Google's export writes "tax\_year"; match as if unescaped.
const plain = (text: string) => text.replace(/\\(?=[!-/:-@[-`{-~])/g, "");

/** Any of the phrases as whole words, ignoring case. */
function anyOf(phrases: string[]): RegExp {
  const escaped = phrases.map((phrase) =>
    plain(phrase).trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/\s+/g, "\\s+"),
  );
  return new RegExp(`(?<![\\p{L}\\p{N}_])(?:${escaped.join("|")})(?![\\p{L}\\p{N}_])`, "giu");
}

export async function loadDocuments(settings: DocumentSetting[], options: LoadOptions) {
  const documents = await readDocuments(settings, options);
  const sections = documents.flatMap(({ name, link, text }, document) => {
    const starts = [{ title: name, start: 0 }, ...headings(text)];
    return starts.flatMap(({ title, start }, i) => {
      const body = text.slice(start, starts[i + 1]?.start ?? text.length).trimEnd();
      const excerpt: RankedExcerpt = { source: `${name}, ${link}`, heading: title, text: body, ranked: true };
      return body ? [{ document, excerpt }] : [];
    });
  });
  const cache = new Map<string, RankedExcerpt[]>();

  function choose(fn: CustomFn): RankedExcerpt[] {
    const pattern = anyOf([...fn.about, fn.fn]);
    const scored = sections.map((s) => ({ ...s, matches: plain(s.excerpt.text).match(pattern)?.length ?? 0 }));
    const matching = scored.filter((s) => s.matches);
    if (!matching.length) return [];
    if (scored.reduce((sum, s) => sum + s.excerpt.text.length, 0) < MAX_CHARS) return scored.map((s) => s.excerpt);
    let left = MAX_CHARS;
    // stable: equal matches keep the more important document first
    const picked = matching
      .sort((a, b) => b.matches - a.matches)
      .filter(({ excerpt }) => {
        // ponytail: a section longer than what is left is skipped, never cut.
        if (excerpt.text.length > left) return false;
        left -= excerpt.text.length;
        return true;
      });
    if (picked.length < matching.length) options.onLeftOut?.(fn.id, matching.length - picked.length);
    return picked.sort((a, b) => a.document - b.document).map((s) => s.excerpt);
  }

  return {
    used: documents.map(({ text: _text, ...used }): UsedDocument => used),
    sectionsFor(fn: CustomFn): RankedExcerpt[] {
      if (!cache.has(fn.id)) cache.set(fn.id, choose(fn));
      return cache.get(fn.id)!;
    },
  };
}
