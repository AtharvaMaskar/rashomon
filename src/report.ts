// The morning report. Figures come only from the saved files and the log.
import type { CaseRecord } from "./case-workflow.ts";
import type { LogEntry } from "./log.ts";
import { coverage } from "./map.ts";
import type { NightState } from "./night.ts";
import { WITNESSES } from "./witness.ts";

const MAX_QUESTIONS = 5;
const MAX_GAPS = 15;

/** Text from a model or a process, inside a code span: it cannot make headings, links or HTML. */
const quoted = (value: unknown): string => {
  const text = typeof value === "string" ? value : String(JSON.stringify(value));
  return `\`${text.replace(/\s+/g, " ").replace(/`/g, "'").slice(0, 600) || " "}\``;
};

const link = (url: string | undefined) =>
  url && /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/\d+$/.test(url) ? ` ${url}` : "";

const real = (record: CaseRecord) =>
  !record.real ? "nothing" : record.real.status === "value" ? quoted(record.real.value) : quoted(record.real);

/** What the swarm's cases and the boundary rules' cases gave, side by side. */
export function tally(results: NightState["results"]) {
  const of = (source: "swarm" | "boundary") => {
    const mine = results.filter((r) => r.origin.source === source);
    return {
      cases: mine.length,
      matches: mine.filter((r) => r.outcome === "match").length,
      disagreements: mine.filter((r) => r.outcome === "differs").length,
      questions: mine.filter((r) => r.status === "question").length,
    };
  };
  return { swarm: of("swarm"), boundary: of("boundary") };
}

export function writeReport(
  state: NightState,
  records: CaseRecord[],
  spend: { totalUsd: number; limitUsd: number },
  log: LogEntry[],
): string {
  const byId = new Map(records.map((record) => [record.case.id, record]));
  const having = (...statuses: string[]) => state.results.filter((r) => statuses.includes(r.status));
  const done = having("merged", "checked");
  const approval = having("needs-approval");
  const questions = having("question");
  const failed = having("failed");
  const gaps = having("gap");
  const events = (name: string) => log.filter((entry) => entry.event === name);
  const missed = state.survey.results.filter((r) => r.outcome === "missed");
  const money = `$${spend.totalUsd.toFixed(2)} of $${spend.limitUsd.toFixed(2)}`;
  const changed = events("changed today")[0]?.functions;
  const changedLine = Array.isArray(changed)
    ? [`Changed today, checked first: ${changed.length ? changed.map(quoted).join(", ") : "none of the checked functions"}.`]
    : [];

  const head = (r: NightState["results"][number]) => {
    const record = byId.get(r.id);
    const what = record ? ` ${record.case.fn} ${quoted(record.case.input)}` : "";
    return `- case ${r.id} (${r.targetId}, from ${r.origin.team ?? r.origin.source})${what}`;
  };
  const list = (lines: string[]) => (lines.length ? lines : ["Nothing."]);

  const asked = questions.slice(0, MAX_QUESTIONS).flatMap((r) => {
    const record = byId.get(r.id);
    if (!record) return [`${head(r)}: its record cannot be read`];
    return [
      head(r),
      ...record.answers.map((a) =>
        a.status === "answer"
          ? `  - ${quoted(a.model)} says ${quoted(a.value)}, quoting ${quoted(a.quote)}`
          : `  - ${quoted(a.model)} says not enough information: ${quoted(a.reason)}`,
      ),
      `  - the code returned ${real(record)}`,
    ];
  });
  if (questions.length > MAX_QUESTIONS) asked.push(`And ${questions.length - MAX_QUESTIONS} more.`);

  const untried = new Map<string, string[]>();
  for (const { targetId, angle, tries } of coverage(state.map)) {
    if (!tries) untried.set(targetId, [...(untried.get(targetId) ?? []), angle]);
  }
  const unheld = Object.entries(state.unheld ?? {}).sort(([a], [b]) => a.localeCompare(b));
  const unheldTotal = unheld.reduce((sum, [, count]) => sum + count, 0);
  const notChecked = [
    ...(unheldTotal
      ? [`- ${unheldTotal} suggested or boundary cases left out, no rules held: ${unheld.map(([what, n]) => `${what}: ${n}`).join("; ")}`]
      : []),
    ...[...untried].map(([targetId, angles]) => `- never tried: ${targetId}, angles ${angles.join(", ")}`),
    ...(state.noRules ?? []).map((id) => `- ${id}: no rules found in the documents`),
    ...gaps.slice(0, MAX_GAPS).map((r) => `${head(r)}: no written rule found, ${quoted(r.reason)}`),
    ...(gaps.length > MAX_GAPS ? [`- and ${gaps.length - MAX_GAPS} more with no written rule`] : []),
    ...(state.current ? [`- case ${state.current.id} was not finished`] : []),
    ...(state.queue.length ? [`- ${state.queue.length} suggested cases were skipped`] : []),
    ...(state.boundaryTotal > state.boundaryPos
      ? [`- ${state.boundaryTotal - state.boundaryPos} boundary cases were skipped`]
      : []),
  ];

  const restarts = events("restarted");
  const gapSeconds = restarts.reduce((sum, e) => sum + (Number(e.secondsSinceLast) || 0), 0);
  const elapsed = ((state.finishedAt ?? state.startedAt) - state.startedAt) / 1000;
  const hours = Math.max(0, elapsed - gapSeconds) / 3600;

  const sides = tally(state.results);
  const compared = (["cases", "matches", "disagreements", "questions"] as const).map(
    (key) => `| ${key} | ${sides.swarm[key]} | ${sides.boundary[key]} |`,
  );

  return [
    "# Rashomon night report",
    "",
    `${state.results.length} cases: ${done.length} done, ${approval.length} need approval, ${questions.length} need an answer, ${gaps.length} with no rule, ${failed.length} failed.`,
    `Spent ${money}; the target's tests missed ${missed.length} of ${state.survey.results.length} planted bugs.`,
    ...changedLine,
    "",
    "## Done",
    ...list(done.map((r) => `${head(r)}: ${r.status}, ${quoted(r.reason)}${link(r.prUrl)}`)),
    "",
    "## Needs your approval",
    ...list(
      approval.map((r) => {
        const record = byId.get(r.id);
        return `${head(r)}: ${quoted(r.reason)}${record ? `; the code returned ${real(record)}` : ""}${link(r.prUrl)}`;
      }),
    ),
    "",
    "## Needs your answer",
    ...list(asked),
    "",
    "## Went wrong",
    ...list([
      ...failed.map((r) => `${head(r)}: ${quoted(r.reason)}${link(r.prUrl)}`),
      ...events("error").map((e) => `- ${quoted(e.reason)}`),
      ...(state.survey.broken ? [`- survey: ${quoted(state.survey.broken)}`] : []),
    ]),
    "",
    "## Not checked",
    ...list(notChecked),
    "",
    ...(state.documents
      ? [
          "## Rules used",
          ...state.documents.map(
            (d) => `- ${quoted(d.name)}: ${quoted(d.link)}, fetched ${d.fetched}, sha256 ${d.sha256.slice(0, 12)}`,
          ),
          "",
        ]
      : []),
    "## Numbers",
    `- hours really running: ${hours.toFixed(2)}`,
    `- restarts: ${restarts.length}, gaps of ${Math.round(gapSeconds)} seconds in total`,
    `- cases: ${state.results.length}`,
    "",
    "| | Swarm | Boundary rules |",
    "| --- | --- | --- |",
    ...compared,
    "",
    `- repeats caught: ${events("repeat").length}`,
    `- teams moved for repeats: ${events("move").length}`,
    `- spend: ${money}`,
    `- planted bugs: ${state.survey.results.length}, missed: ${missed.length}`,
    "- Situations are told apart by single limits, so two cases that differ only in a combined total can count as the same.",
    "",
    `The witnesses' agreement is a clue, not proof. All three are Claude models (${WITNESSES.map((w) => w.model).join(", ")}) and may share mistakes.`,
    "",
  ].join("\n");
}
