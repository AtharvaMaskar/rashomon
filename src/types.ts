export type Json = string | number | boolean | null | Json[] | { [key: string]: Json };

export type Case = {
  id: string;
  targetCommit: string;
  fn: string;
  input: Json;
  /** Dotted path into the result, such as "total" or "breakdown.basicRateTax"; "" means the whole result. */
  field: string;
};

export type Excerpt = {
  source: string;
  heading: string;
  text: string;
};

export type WitnessRequest = {
  fn: string;
  signature: string;
  input: Json;
  field: string;
  excerpts: Excerpt[];
};

export type WitnessAnswer =
  // `retried`: the first reply had no usable quote, so the request was sent again with one line added
  | { model: string; status: "answer"; value: Json; excerpt: number; quote: string; reason: string; retried?: true }
  | { model: string; status: "not-enough-information"; reason: string; retried?: true };

export type RunResult =
  | { status: "value"; value: Json }
  | { status: "error"; message: string }
  | { status: "timeout" };

export type Outcome = "match" | "differs" | "split" | "no-rule";
