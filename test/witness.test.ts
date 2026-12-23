import assert from "node:assert/strict";
import { test } from "node:test";
import { functionModel } from "@future-agi/omega-core/testing";
import { decide } from "../src/compare.ts";
import type { Cost } from "../src/tirion.ts";
import type { WitnessRequest } from "../src/types.ts";
import { buildPrompt, createWitnesses, parseAnswer, WITNESSES } from "../src/witness.ts";

const request: WitnessRequest = {
  fn: "calculateTax",
  signature: "calculateTax(income: number)",
  input: { income: 100 },
  field: "total",
  excerpts: [{ source: "README.md", heading: "Rates", text: "Tax is 20%\nof income." }],
};
const reply = { status: "answer", valueJson: "20", excerpt: 1, quote: "Tax is 20% of income.", reason: "rate" };

test("the prompt holds the request's fields and nothing else", () => {
  const extra = {
    ...request,
    code: "return income * 0.25",
    result: { status: "value", value: 987654 },
    excerpts: [{ ...request.excerpts[0]!, secret: "hidden-on-excerpt" }],
  };
  const prompt = buildPrompt(extra);
  assert.doesNotMatch(prompt, /0\.25|987654|hidden-on-excerpt/);
  assert.match(prompt, /\[1\] README\.md, "Rates"\nTax is 20%/);
});

test("parseAnswer accepts a real quote across whitespace", () => {
  assert.deepEqual(parseAnswer(reply, request, "m"), {
    model: "m", status: "answer", value: 20, excerpt: 1, quote: reply.quote, reason: "rate",
  });
});

test("a wrong excerpt number with a correct quote points to the excerpt holding it", () => {
  const other = { source: "README.md", heading: "Other", text: "Nothing here." };
  const two = { ...request, excerpts: [other, ...request.excerpts, ...request.excerpts] };
  const cited = (excerpt: number) => {
    const answer = parseAnswer({ ...reply, excerpt }, two, "m");
    return answer.status === "answer" ? answer.excerpt : answer.status;
  };
  // a right number is kept even when an earlier excerpt holds the quote too
  assert.equal(cited(3), 3);
  for (const wrong of [0, 1, 9]) assert.equal(cited(wrong), 2);
});

test("parseAnswer rejects what it cannot verify", () => {
  const bad = [
    { ...reply, quote: "Tax is 25% of income." },
    { ...reply, quote: "  " },
    { ...reply, excerpt: 2, quote: "Tax is 25% of income." },
    { ...reply, valueJson: "twenty" },
    { ...reply, valueJson: "1e999" },
    { ...reply, status: "sure" },
    null,
  ];
  for (const raw of bad) assert.equal(parseAnswer(raw, request, "m").status, "not-enough-information");
});

test("the Anthropic request carries the key and model and offers no tool", async (t) => {
  const sent: { headers: Headers; body: any }[] = [];
  t.mock.method(globalThis, "fetch", async (_url: unknown, init: RequestInit) => {
    sent.push({ headers: new Headers(init.headers), body: JSON.parse(String(init.body)) });
    const events = [
      { type: "message_start", message: { id: "msg_1", role: "assistant", content: [], usage: { input_tokens: 1, output_tokens: 1 } } },
      { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } },
      { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: JSON.stringify(reply) } },
      { type: "content_block_stop", index: 0 },
      { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 1 } },
      { type: "message_stop" },
    ];
    return new Response(events.map((e) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`).join(""), {
      headers: { "content-type": "text/event-stream" },
    });
  });
  const answer = await createWitnesses({ apiKey: "test-key" })(2, request);
  assert.equal(answer.status, "answer");
  assert.equal(sent.length, 1);
  assert.equal(sent[0]!.headers.get("x-api-key"), "test-key");
  assert.equal(sent[0]!.body.model, "claude-fable-5-2");
  assert.equal(sent[0]!.body.tools, undefined);
});

test("a witness call is cut off after three minutes, even while nothing fails", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  // an answer that keeps arriving, so that no idle limit ends it
  let ping = () => {};
  t.mock.method(globalThis, "fetch", async (_url: unknown, init: RequestInit) => {
    const body = new ReadableStream<Uint8Array>({
      start(stream) {
        ping = () => stream.enqueue(new TextEncoder().encode('event: ping\ndata: {"type":"ping"}\n\n'));
        init.signal!.addEventListener("abort", () => stream.error(init.signal!.reason));
        ping();
      },
    });
    return new Response(body, { headers: { "content-type": "text/event-stream" } });
  });
  let failed = "";
  createWitnesses({ apiKey: "test-key" })(0, request).catch((error) => (failed = String(error)));
  const settle = async () => {
    for (let i = 0; i < 20; i++) await new Promise((resolve) => setImmediate(resolve));
  };
  await settle();
  for (let seconds = 30; seconds < 180; seconds += 30) {
    t.mock.timers.tick(30_000);
    ping();
    await settle();
  }
  assert.equal(failed, "");
  t.mock.timers.tick(30_000);
  await settle();
  assert.match(failed, /totalTimeoutMs/);
});

test("each witness call is costed from its usage, or five cents without it", async () => {
  const usage = { inputTokens: 1_000_000, outputTokens: 1_000_000, cacheReadInputTokens: 900_000 };
  const providers = WITNESSES.map(({ id }, i) =>
    functionModel({ id, respond: () => ({ content: JSON.stringify(reply), ...(i === 2 ? {} : { usage }) }) }),
  );
  const seen: Cost[] = [];
  const ask = createWitnesses({ apiKey: "unused", providers, onCost: (cost) => seen.push(cost) });
  for (const i of [0, 1, 2]) await ask(i, request);
  assert.deepEqual(seen.map((c) => [c.source, c.model, c.usd]), [
    ["claude", "claude-opus-5-6", 24],
    ["claude", "claude-sonnet-5-6", 12],
    ["claude", "claude-fable-5-2", 0.05],
  ]);
});

test("the third witness is priced at 8 and 40 dollars per million tokens", async () => {
  const usage = { inputTokens: 1_000_000, outputTokens: 1_000_000 };
  const providers = WITNESSES.map(({ id }) => functionModel({ id, respond: () => ({ content: JSON.stringify(reply), usage }) }));
  const seen: Cost[] = [];
  await createWitnesses({ apiKey: "unused", providers, onCost: (cost) => seen.push(cost) })(2, request);
  assert.equal(seen[0]!.usd, 48);
});

test("a refused reply is still costed", async () => {
  const usage = { inputTokens: 1_000_000, outputTokens: 0 };
  const providers = WITNESSES.map(({ id }) => functionModel({ id, respond: () => ({ content: "not json", usage }) }));
  const seen: Cost[] = [];
  const ask = createWitnesses({ apiKey: "unused", providers, onCost: (cost) => seen.push(cost) });
  await assert.rejects(ask(0, request));
  assert.equal(seen.length, 1);
  assert.ok(seen[0]!.usd >= 4, String(seen[0]!.usd));
});

test("a failed witness call without usage is guessed at, unless the API refused it", async () => {
  const cost = async (error: Error) => {
    const providers = WITNESSES.map(({ id }) =>
      functionModel({
        id,
        respond: () => {
          throw error;
        },
      }),
    );
    const seen: Cost[] = [];
    await assert.rejects(createWitnesses({ apiKey: "unused", providers, onCost: (c) => seen.push(c) })(0, request));
    return seen.map((c) => c.usd);
  };
  assert.deepEqual(await cost(new Error("the stream was cut")), [0.15]);
  assert.deepEqual(await cost(Object.assign(new Error("refused"), { status: 401 })), []);
});

test("an answer without a found quote is asked for once more, and both calls are priced", async () => {
  const usage = { inputTokens: 1_000_000, outputTokens: 0 };
  for (const second of [reply, { ...reply, quote: "" }]) {
    const replies = [{ ...reply, quote: "not written anywhere" }, second, reply];
    let calls = 0;
    const providers = WITNESSES.map(({ id }) =>
      functionModel({ id, respond: () => ({ content: JSON.stringify(replies[calls++]), usage }) }),
    );
    const seen: Cost[] = [];
    const ask = createWitnesses({ apiKey: "unused", providers, onCost: (cost) => seen.push(cost) });
    const answer = await ask(0, request);
    assert.equal(answer.status, second === reply ? "answer" : "not-enough-information");
    assert.equal(calls, 2);
    assert.equal(seen.length, 2);
    const [first, again] = providers[0]!.requests.map((r) => JSON.stringify(r.messages));
    assert.doesNotMatch(first!, /Your last reply/);
    assert.match(again!, /Your last reply had no quote found word for word/);
    assert.doesNotMatch(again!, /not written anywhere/);
  }
});

test("when the second question fails, the first reply stands", async () => {
  let calls = 0;
  const providers = WITNESSES.map(({ id }) =>
    functionModel({
      id,
      respond: () => {
        if (calls++) throw Object.assign(new Error("refused"), { status: 400 });
        return JSON.stringify({ ...reply, quote: "not written anywhere" });
      },
    }),
  );
  const answer = await createWitnesses({ apiKey: "unused", providers })(0, request);
  assert.equal(answer.status, "not-enough-information");
  assert.equal(answer.retried, true);
  assert.equal(calls, 2);
});

test("ask runs one tool-less witness per index; two against one is split", async () => {
  const providers = WITNESSES.map(({ id }, i) =>
    functionModel({ id, respond: () => JSON.stringify({ ...reply, valueJson: i === 2 ? "25" : "20" }) }),
  );
  const ask = createWitnesses({ apiKey: "unused", providers });
  const answers = await Promise.all([0, 1, 2].map((i) => ask(i, request)));
  assert.deepEqual(answers.map((a) => a.model), WITNESSES.map((w) => w.model));
  assert.equal(decide(answers, { status: "value", value: { total: 20 } }, "total"), "split");
  for (const provider of providers) {
    assert.equal(provider.calls, 1);
    assert.equal(provider.requests[0]!.tools?.length ?? 0, 0);
  }
  await assert.rejects(ask(3, request), RangeError);
});
