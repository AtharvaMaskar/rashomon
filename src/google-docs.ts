import { pathToFileURL } from "node:url";
import { headings } from "./rules.ts";
import type { Excerpt } from "./types.ts";

type GoogleDoc = { title: string; markdown: string; url: string };

const LIMIT = 2 * 1024 * 1024;
const NOT_SHARED = "This document is not shared. In Google Docs choose Share, then Anyone with the link.";

function documentId(link: string): string {
  const url = URL.parse(link);
  const id = /^\/document\/d\/([\w-]{20,})(?:\/|$)/.exec(url?.pathname ?? "")?.[1];
  if (!id || url!.origin !== "https://docs.google.com" || url!.username || url!.password) {
    throw new Error("Not a Google Docs link. Expected https://docs.google.com/document/d/<id>/...");
  }
  return id;
}

async function download(address: string, fetch: typeof globalThis.fetch): Promise<Response> {
  const signal = AbortSignal.timeout(20_000);
  let url = new URL(address);
  for (let redirects = 0; ; redirects++) {
    const response = await fetch(url.href, { redirect: "manual", credentials: "omit", signal });
    if (![301, 302, 303, 307, 308].includes(response.status)) return response;
    await response.body?.cancel();
    if (redirects === 5) throw new Error("Google Docs redirected too many times.");
    const location = response.headers.get("location");
    if (!location) throw new Error("Google Docs sent a redirect with no address.");
    url = new URL(location, url);
    if (url.hostname === "accounts.google.com") throw new Error(NOT_SHARED);
    const allowed = url.hostname === "docs.google.com" || url.hostname.endsWith(".googleusercontent.com");
    if (url.protocol !== "https:" || url.port || !allowed) {
      throw new Error(`Refused a redirect to ${url.protocol}//${url.host}.`);
    }
  }
}

async function readText(response: Response): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  // Throwing inside the loop cancels the stream.
  for await (const chunk of response.body ?? []) {
    size += chunk.byteLength;
    if (size > LIMIT) throw new Error("The document is larger than 2 MB.");
    chunks.push(chunk);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

function withoutImages(markdown: string): string {
  const ids = new Set<string>();
  const rest = markdown
    .replace(/!\[[^[\]]*\]\([ \t]*<?data:image\/[^)\n]*\)/gi, "")
    .replace(/^\[([^[\]\n]+)\]:[ \t]*<?data:image\/.*(?:\n|$)/gim, (_, id: string) => {
      ids.add(id);
      return "";
    });
  return rest.replace(/!\[[^[\]]*\]\[([^[\]\n]+)\]/g, (image, id: string) => (ids.has(id) ? "" : image));
}

/** The file name Google gives the export is the document's title. */
function exportName(header: string): string | undefined {
  const encoded = /filename\*=UTF-8''([^;]+)/i.exec(header)?.[1];
  let name = /filename="([^"]*)"/i.exec(header)?.[1];
  try {
    if (encoded) name = decodeURIComponent(encoded);
  } catch {
    // A badly encoded name: keep the plain one.
  }
  return name?.replace(/\.md$/i, "").trim() || undefined;
}

export async function loadGoogleDoc(link: string, { fetch = globalThis.fetch } = {}): Promise<GoogleDoc> {
  const address = `https://docs.google.com/document/d/${documentId(link)}`;
  const response = await download(`${address}/export?format=md`, fetch);
  const html = /^\s*text\/html/i.test(response.headers.get("content-type") ?? "");
  if (!response.ok || html) {
    await response.body?.cancel();
    if (html || response.status === 401 || response.status === 403) throw new Error(NOT_SHARED);
    throw new Error(`Google Docs answered ${response.status}.`);
  }
  const markdown = withoutImages(await readText(response));
  const title = exportName(response.headers.get("content-disposition") ?? "") ?? headings(markdown)[0]?.title;
  return { title: title || "Untitled document", markdown, url: `${address}/edit` };
}

/** Whole sections that mention a term, ignoring case, most mentions first. */
export function excerptsFromDoc(doc: GoogleDoc, terms: string[], maxChars = 12000): Excerpt[] {
  // Google's export writes "1\.5" and "tax\_year"; match as if unescaped, return as written.
  const plain = (text: string) => text.replace(/\\(?=[!-/:-@[-`{-~])/g, "").toLowerCase();
  const wanted = terms.map(plain).filter((term) => term.trim() !== "");
  const all = headings(doc.markdown);
  const starts = [{ title: doc.title, start: 0 }, ...all];
  const sections = starts.map(({ title, start }, i) => {
    const text = doc.markdown.slice(start, starts[i + 1]?.start ?? doc.markdown.length).trimEnd();
    const found = plain(text);
    return { heading: title, text, matches: wanted.reduce((n, term) => n + found.split(term).length - 1, 0) };
  });
  let left = maxChars;
  const excerpts: Excerpt[] = [];
  for (const { heading, text, matches } of sections.sort((a, b) => b.matches - a.matches)) {
    // ponytail: a section longer than what is left is skipped, never cut; a long document without headings gives nothing.
    if (matches === 0 || text.length > left) continue;
    left -= text.length;
    excerpts.push({ source: doc.url, heading, text });
  }
  return excerpts;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [link, ...terms] = process.argv.slice(2);
  if (!link) {
    console.error("Usage: node src/google-docs.ts <link> [term...]");
    process.exitCode = 1;
  } else {
    try {
      const excerpts = excerptsFromDoc(await loadGoogleDoc(link), terms);
      if (excerpts.length === 0) console.error("No excerpts: no section that fits mentions any of the terms.");
      for (const e of excerpts) console.log(`--- ${e.heading} (${e.source})\n${e.text}\n`);
    } catch (error) {
      console.error(error instanceof Error ? error.message : String(error));
      process.exitCode = 1;
    }
  }
}
