// The morning report. Every fact, table and link comes from the saved files and the log; the words may be a model's.
import type { CaseRecord } from "./case-workflow.ts";
import { pick } from "./compare.ts";
import type { LogEntry } from "./log.ts";
import { coverage } from "./map.ts";
import type { NightState } from "./night.ts";
import type { Excerpt, Json } from "./types.ts";
import { WITNESSES } from "./witness.ts";

/** A case's saved record, with the excerpts its witnesses were shown. */
export type ReportRecord = CaseRecord & { excerpts?: Excerpt[] };
export type Finding = { caseId: string; title: string; story: string; whyItMatters: string; whatToDo: string };
/** The words of a report: the writer's, or our program's own. */
export type Writing = { opening: string; findings: Finding[]; confirmed: string; unknown: string; tomorrow: string };

const MAX_EXAMPLES = 3;
const MAX_ERRORS = 20;

export type FactWitness =
  | { says: Json; reason: string; quote: string; source: string }
  | { says: "not enough information"; reason: string };
export type FactCase = {
  caseId: string;
  function: string;
  status: string;
  foundBy: string;
  whyItStopped: string;
  input?: Json;
  codeGave?: Json;
  witnesses: FactWitness[];
  link?: string;
};

const STATUS = {
  merged: "test added to the code",
  checked: "matched, no test added",
  "needs-approval": "needs your approval",
  question: "needs your answer",
  gap: "no written rule",
  failed: "failed",
} as const;

const ANGLE_WORDS = { money: "amounts", time: "dates and years", people: "kinds of people", order: "the order of events" };

/** Text from a model or a process, inside a code span: it cannot make headings, links or HTML. */
const quoted = (value: unknown): string => {
  const text = typeof value === "string" ? value : String(JSON.stringify(value));
  return `\`${text.replace(/\s+/g, " ").replace(/`/g, "'").slice(0, 600) || " "}\``;
};

/** The same inside a table, where a bar would start a new column. */
const cell = (value: unknown) => quoted(value).replace(/\|/g, "\\|");

/** A writer's sentence as ordinary text: every mark that could make Markdown or HTML is escaped. */
const prose = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_[\]<>#|~!&]/g, "\\$&")
    .replace(/^([-+=])/, "\\$1")
    .replace(/^(\d+)([.)])/, "$1\\$2");

const PR = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/;
const cut = (text: unknown, most: number) => String(text ?? "").slice(0, most);
const round = (n: number) => Math.round(n * 100) / 100;

/** Runs from before the scouts were a swarm saved the source beside the result. */
const sourceOf = (r: NightState["results"][number]) => r.origin?.source ?? ((r as { source?: string }).source === "boundary" ? "boundary" : "swarm");

/** What the swarm's cases and the boundary rules' cases gave, side by side. */
export function tally(results: NightState["results"]) {
  const of = (source: "swarm" | "boundary") => {
    const mine = results.filter((r) => sourceOf(r) === source);
    return {
      cases: mine.length,
      matches: mine.filter((r) => r.outcome === "match").length,
      disagreements: mine.filter((r) => r.outcome === "differs").length,
      questions: mine.filter((r) => r.status === "question").length,
    };
  };
  return { swarm: of("swarm"), boundary: of("boundary") };
}

function factCase(result: NightState["results"][number], record: ReportRecord | undefined): FactCase {
  const origin = result.origin ?? { source: sourceOf(result) };
  const real = record?.real;
  const gave = !real
    ? undefined
    : real.status === "value"
      ? (pick(real.value, record.case.field) ?? real.value)
      : real.status === "error"
        ? `an error: ${cut(real.message, 300)}`
        : "no answer in time";
  return {
    caseId: result.id,
    function: record?.case.fn ?? result.targetId,
    status: STATUS[result.status],
    foundBy:
      origin.source === "boundary"
        ? "the fixed edge-value rules"
        : `an AI scout looking at ${origin.angle ? ANGLE_WORDS[origin.angle] : "the code"}`,
    whyItStopped: cut(result.reason, 600),
    ...(record ? { input: record.case.input } : {}),
    ...(gave === undefined ? {} : { codeGave: gave }),
    witnesses: (record?.answers ?? []).map((a): FactWitness => {
      if (a.status !== "answer") return { says: "not enough information", reason: cut(a.reason, 300) };
      const excerpt = record!.excerpts?.[a.excerpt - 1];
      return {
        says: a.value,
        reason: cut(a.reason, 300),
        quote: cut(a.quote, 600),
        source: excerpt ? `${excerpt.source}, ${excerpt.heading}` : "not recorded",
      };
    }),
    ...(result.prUrl && PR.test(result.prUrl) ? { link: result.prUrl } : {}),
  };
}

/** Everything the report may say. */
export function facts(
  state: NightState,
  records: ReportRecord[],
  spend: { totalUsd: number; limitUsd: number },
  log: LogEntry[],
) {
  const byId = new Map(records.map((record) => [record.case.id, record]));
  const events = (name: string) => log.filter((entry) => entry.event === name);
  const count = (status: NightState["results"][number]["status"]) =>
    state.results.filter((r) => r.status === status).length;

  const restarts = events("restarted").map((e) => Math.round(Number(e.secondsSinceLast) || 0));
  const down = restarts.reduce((sum, seconds) => sum + seconds, 0);
  const elapsed = ((state.finishedAt ?? state.startedAt) - state.startedAt) / 1000;

  const cases = state.results.filter((r) => r.status !== "gap").map((r) => factCase(r, byId.get(r.id)));
  const gaps = new Map<string, FactCase[]>();
  for (const result of state.results.filter((r) => r.status === "gap")) {
    const found = factCase(result, byId.get(result.id));
    gaps.set(found.function, [...(gaps.get(found.function) ?? []), found]);
  }

  const untried = new Map<string, string[]>();
  for (const { targetId, angle, tries } of coverage(state.map)) {
    if (!tries) untried.set(targetId, [...(untried.get(targetId) ?? []), angle]);
  }
  const leftOut = Object.entries(state.unheld ?? {})
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([what, n]) => ({ what, count: n }));
  const changed = events("changed today")[0]?.functions;
  // the built-in library has no list of documents: the ones the witnesses quoted stand for it
  const sources = [...cases, ...[...gaps.values()].flat()].flatMap((c) =>
    c.witnesses.flatMap((w) => ("source" in w ? [w.source] : [])),
  );

  return {
    date: new Date(state.finishedAt ?? state.startedAt).toISOString().slice(0, 10),
    night: {
      hoursRunning: round(Math.max(0, elapsed - down) / 3600),
      restarts: restarts.length,
      killsOnPurpose: events("watchdog: deliberate kill (chaos)").length,
      secondsToRecover: restarts,
      secondsDownInTotal: down,
    },
    money: { spentBeforeReportUsd: round(spend.totalUsd), limitUsd: round(spend.limitUsd) },
    counts: {
      cases: state.results.length,
      testsAdded: count("merged"),
      matchedNoTestAdded: count("checked"),
      needsApproval: count("needs-approval"),
      needsAnswer: count("question"),
      waitingForYou: count("needs-approval") + count("question"),
      noRule: count("gap"),
      failed: count("failed"),
      fromScouts: state.results.filter((r) => sourceOf(r) === "swarm").length,
      fromEdgeRules: state.results.filter((r) => sourceOf(r) === "boundary").length,
      plantedBugs: state.survey.results.length,
      plantedBugsMissedByExistingTests: state.survey.results.filter((r) => r.outcome === "missed").length,
      repeatsCaught: events("repeat").length,
      teamsMovedForRepeats: events("move").length,
      errors: events("error").length,
      suggestionsSkipped: state.queue.length,
      edgeCasesSkipped: Math.max(0, state.boundaryTotal - state.boundaryPos),
      leftOutForWantOfRules: leftOut.reduce((sum, item) => sum + item.count, 0),
    },
    ...(Array.isArray(changed) ? { changedToday: changed.map(String) } : {}),
    documents: state.documents
      ? state.documents.map((d) => ({ name: d.name, link: d.link, fetched: d.fetched.slice(0, 10) }))
      : [...new Set(sources)].map((name) => ({ name })),
    cases,
    // ponytail: a few examples stand for each group; the rest stay in their case folders
    noRule: [...gaps].map(([fn, found]) => ({ function: fn, count: found.length, examples: found.slice(0, MAX_EXAMPLES) })),
    functionsWithoutRules: state.noRules ?? [],
    neverTried: [...untried].map(([fn, angles]) => ({ function: fn, angles })),
    leftOut,
    errors: events("error").slice(0, MAX_ERRORS).map((e) => cut(e.reason, 300)),
    ...(state.survey.broken ? { plantedBugCheckBroke: cut(state.survey.broken, 300) } : {}),
    ...(state.current ? { unfinishedCase: state.current.id } : {}),
  };
}
export type Facts = ReturnType<typeof facts>;

export const isOpen = (c: FactCase) => c.status === STATUS["needs-approval"] || c.status === STATUS.question;

const spaced = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/[._:]/g, " ").toLowerCase();

const MONEY = /income|allowance|paid|profits|pay ?bill|earnings|salary|amount|price|total|fee|contribution/;
const titled = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** 1234.5 as "£1,234.50". Fractions of a penny are kept in an input, as they may be the point of the case. */
function pounds(n: number, exact = false): string {
  const digits = Number.isInteger(n) ? 0 : 2;
  const most = exact ? Math.max(digits, 10) : digits;
  return `${n < 0 ? "minus " : ""}£${Math.abs(n).toLocaleString("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: most })}`;
}

/** An input as "Income tax: tax year 2025/26, taxable annual income £12,570". */
function situation(c: FactCase): string {
  if (c.input === undefined) return "not recorded";
  // ponytail: pounds and these words fit the tax library; another project's amounts need its own currency.
  const flat = (value: Json, name: string): string[] => {
    if (value !== null && typeof value === "object" && !Array.isArray(value)) {
      return Object.entries(value).flatMap(([key, child]) => flat(child, spaced(key)));
    }
    const words = typeof value === "number" && MONEY.test(name) ? pounds(value, true) : typeof value === "string" ? value : JSON.stringify(value);
    return [`${name} ${words}`.trim()];
  };
  return `${titled(spaced(c.function).replace(/^calculate /, ""))}: ${flat(c.input, "").join(", ")}`;
}

/** A result to read: rounded to the penny when it is a number. */
const shown = (value: Json | undefined): string =>
  value === undefined ? "not recorded" : cell(typeof value === "number" ? pounds(value) : value);

/** Our program's own short words, for when there are no writer's. */
function ownWords(data: Facts): Writing {
  const { counts } = data;
  return {
    opening: `The crew looked at ${counts.cases} cases. It added ${counts.testsAdded} tests to the code and found no written rule for ${counts.noRule} cases. Waiting for you: ${counts.needsApproval} to approve and ${counts.needsAnswer} to answer.`,
    findings: data.cases.filter(isOpen).map((c) => ({
      caseId: c.caseId,
      title: `${c.status === STATUS.question ? "A question" : "A possible bug"} about ${spaced(c.function)}`,
      story: c.whyItStopped,
      whyItMatters: "",
      whatToDo: "",
    })),
    confirmed: counts.testsAdded
      ? "Each new test holds the code to the answer it gives today, which matched what the witnesses read in the rules."
      : "No tests were added.",
    unknown: counts.noRule ? "For these cases the written rules did not settle the answer." : "Nothing.",
    tomorrow: counts.waitingForYou ? "Look at the cases waiting for you." : "Nothing is waiting for you.",
  };
}

const list = (lines: string[]) => (lines.length ? lines : ["Nothing."]);
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => "---"), ...rows].map((row) => `| ${row.join(" | ")} |`);

function finding(c: FactCase, words: Finding | undefined): string[] {
  const answers = c.witnesses.map((w, i) => [
    `Witness ${i + 1} says`,
    `${"quote" in w ? shown(w.says) : "not enough information"}, because ${cell(w.reason)}`,
  ]);
  const rules = new Map(c.witnesses.flatMap((w) => ("quote" in w ? [[w.quote, w.source]] : [])));
  return [
    `### ${prose(words?.title ?? spaced(c.function))}`,
    "",
    ...[words?.story, words?.whyItMatters, words?.whatToDo].flatMap((text) => (text ? [prose(text), ""] : [])),
    ...table(
      ["What", "Detail"],
      [
        ["The situation", cell(situation(c))],
        ["The code gives", shown(c.codeGave)],
        ...answers,
        ...[...rules].map(([quote, source]) => ["The quoted rule", `${cell(quote)} from ${cell(source)}`]),
        ["Link", c.link ?? "none"],
      ],
    ),
    "",
  ];
}

/** `writing` is the writer's, already checked; without it our program's own words are used. */
export function writeReport(
  state: NightState,
  records: ReportRecord[],
  spend: { totalUsd: number; limitUsd: number },
  log: LogEntry[],
  writing: Writing | null = null,
  running = false,
): string {
  const data = facts(state, records, spend, log);
  const words = writing ?? ownWords(data);
  const byline = writing
    ? "The words are by a Claude model; the facts, tables and links are by our program."
    : running
      ? "The night is still running. This short version is by our program."
      : "Written by our program: the writer's version was not available or did not pass its checks. The log says which.";
  const open = (status: string) => {
    const mine = data.cases.filter((c) => c.status === status);
    return mine.length
      ? mine.flatMap((c) => finding(c, words.findings.find((f) => f.caseId === c.caseId)))
      : ["Nothing.", ""];
  };
  const added = data.cases.filter((c) => c.status === STATUS.merged);
  const { counts, night } = data;
  const sides = tally(state.results);
  const exact = JSON.stringify(data, null, 2);
  // longer than any run of backticks inside, so the block cannot be closed early
  const fence = "`".repeat(Math.max(3, ...[...exact.matchAll(/`+/g)].map((run) => run[0].length + 1)));

  const notChecked = [
    ...(counts.leftOutForWantOfRules
      ? [`- ${counts.leftOutForWantOfRules} suggested or boundary cases left out, no rules held: ${data.leftOut.map((i) => `${i.what}: ${i.count}`).join("; ")}`]
      : []),
    ...data.neverTried.map((t) => `- never tried: ${t.function}, angles ${t.angles.join(", ")}`),
    ...(data.unfinishedCase ? [`- case ${data.unfinishedCase} was not finished`] : []),
    ...(counts.suggestionsSkipped ? [`- ${counts.suggestionsSkipped} suggested cases were skipped`] : []),
    ...(counts.edgeCasesSkipped ? [`- ${counts.edgeCasesSkipped} boundary cases were skipped`] : []),
  ];

  return [
    `# Rashomon night report, ${data.date}`,
    "",
    byline,
    "",
    prose(words.opening),
    "",
    ...(data.changedToday
      ? [`Changed today, checked first: ${data.changedToday.length ? data.changedToday.map(quoted).join(", ") : "none of the checked functions"}.`, ""]
      : []),
    "## Needs your approval",
    "",
    ...open(STATUS["needs-approval"]),
    "## Needs your answer",
    "",
    ...open(STATUS.question),
    "## Added to the code",
    "",
    prose(words.confirmed),
    "",
    ...(added.length
      ? [...table(["The situation", "The code gives", "Test"], added.map((c) => [cell(situation(c)), shown(c.codeGave), c.link ?? "none"])), ""]
      : []),
    "## The rules don't say",
    "",
    prose(words.unknown),
    "",
    ...data.noRule.map(
      (g) => `- ${quoted(g.function)}: ${g.count} with no written rule, for example case ${g.examples[0]!.caseId}, ${quoted(situation(g.examples[0]!))}`,
    ),
    ...data.functionsWithoutRules.map((id) => `- ${quoted(id)}: no rules found in the documents`),
    "",
    "## What went wrong",
    "",
    ...list([
      ...data.cases
        .filter((c) => c.status === STATUS.failed)
        .map((c) => `- case ${c.caseId} (${quoted(c.function)}): ${quoted(c.whyItStopped)}${c.link ? ` ${c.link}` : ""}`),
      ...data.errors.map((reason) => `- ${quoted(reason)}`),
      ...(counts.errors > data.errors.length ? [`- and ${counts.errors - data.errors.length} more errors, in the log`] : []),
      ...(data.plantedBugCheckBroke ? [`- planted bug check: ${quoted(data.plantedBugCheckBroke)}`] : []),
    ]),
    "",
    "## Tomorrow",
    "",
    prose(words.tomorrow),
    "",
    "## The numbers",
    "",
    `- cases: ${counts.cases}: ${counts.testsAdded} tests added, ${counts.matchedNoTestAdded} matched with no test added, ${counts.needsApproval} need approval, ${counts.needsAnswer} need an answer, ${counts.noRule} with no rule, ${counts.failed} failed`,
    `- spend: $${spend.totalUsd.toFixed(2)} of $${spend.limitUsd.toFixed(2)}`,
    `- hours really running: ${night.hoursRunning.toFixed(2)}`,
    `- restarts: ${night.restarts} (${night.killsOnPurpose} kills on purpose), ${night.secondsDownInTotal} seconds to recover in total`,
    `- planted bugs: ${counts.plantedBugs}, missed by the target's tests: ${counts.plantedBugsMissedByExistingTests}`,
    `- repeats caught: ${counts.repeatsCaught}, teams moved for repeats: ${counts.teamsMovedForRepeats}`,
    "- Situations are told apart by single limits, so two cases that differ only in a combined total can count as the same.",
    "",
    ...table(
      ["", "Swarm", "Boundary rules"],
      (["cases", "matches", "disagreements", "questions"] as const).map((key) => [
        key,
        String(sides.swarm[key]),
        String(sides.boundary[key]),
      ]),
    ),
    "",
    "Not checked:",
    "",
    ...list(notChecked),
    "",
    ...(state.documents
      ? [
          "Rules used:",
          "",
          ...state.documents.map(
            (d) => `- ${quoted(d.name)}: ${quoted(d.link)}, fetched ${d.fetched}, sha256 ${d.sha256.slice(0, 12)}`,
          ),
          "",
        ]
      : []),
    `The witnesses' agreement is a clue, not proof. All three are Claude models (${WITNESSES.map((w) => w.model).join(", ")}) and may share mistakes.`,
    "",
    "<details>",
    "<summary>Exact data</summary>",
    "",
    `${fence}json`,
    exact,
    fence,
    "",
    "</details>",
    "",
  ].join("\n");
}
