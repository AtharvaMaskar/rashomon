const API = "https://sonarcloud.io/api";

export async function waitForGate({
  projectKey,
  pullRequest,
  token,
  headSha,
  timeoutMs,
  fetch = globalThis.fetch,
  sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)),
}: {
  projectKey: string;
  pullRequest: number | string;
  token: string;
  headSha: string;
  timeoutMs: number;
  fetch?: typeof globalThis.fetch;
  sleep?: (ms: number) => Promise<unknown>;
}): Promise<"OK" | "ERROR" | "UNKNOWN"> {
  const start = Date.now();
  let slept = 0;
  // counting the sleeps too keeps the limit true when sleep is replaced
  const remaining = () => timeoutMs - Math.max(Date.now() - start, slept);
  const project = encodeURIComponent(projectKey);

  async function get(path: string): Promise<any> {
    const response = await fetch(`${API}/${path}`, {
      headers: { authorization: `Bearer ${token}` },
      signal: AbortSignal.timeout(Math.max(1, Math.min(remaining(), 30_000))),
    });
    return response.ok ? response.json() : null;
  }

  for (let delay = 3000; remaining() > 0; delay = Math.min(delay * 1.5, 15_000)) {
    try {
      // the commit is checked first, so the status read after it cannot be an older one
      const list = await get(`project_pull_requests/list?project=${project}`);
      const entry = list?.pullRequests?.find((pr: any) => pr?.key === String(pullRequest));
      if (entry?.commit?.sha === headSha) {
        const gate = await get(
          `qualitygates/project_status?projectKey=${project}&pullRequest=${encodeURIComponent(pullRequest)}`,
        );
        const status = gate?.projectStatus?.status;
        if (status === "OK" || status === "ERROR") return status;
      }
    } catch {
      // network error or bad JSON: try again; nothing is logged, so the token cannot leak
    }
    const wait = Math.min(delay, remaining());
    if (wait <= 0) break;
    await sleep(wait);
    slept += wait;
  }
  return "UNKNOWN";
}
