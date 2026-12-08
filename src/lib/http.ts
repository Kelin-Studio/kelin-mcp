/** Small fetch helper shared by the tools that read a website. */

export const USER_AGENT = "kelin-mcp/1.1 (+https://www.kelin.studio/developers)";

export interface Fetched {
  url: string;
  status: number;
  redirects: number;
  headers: Headers;
  body: string;
  bytes: number;
  ms: number;
}

export async function fetchText(url: string, timeoutMs = 15000): Promise<Fetched> {
  const start = Date.now();
  let current = url;
  let redirects = 0;
  for (;;) {
    const res = await fetch(current, {
      redirect: "manual",
      headers: { "user-agent": USER_AGENT, accept: "text/html,application/xhtml+xml,text/plain,*/*;q=0.5" },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location && redirects < 8) {
      current = new URL(location, current).toString();
      redirects += 1;
      await res.arrayBuffer();
      continue;
    }
    const buffer = await res.arrayBuffer();
    return {
      url: current,
      status: res.status,
      redirects,
      headers: res.headers,
      body: new TextDecoder().decode(buffer),
      bytes: buffer.byteLength,
      ms: Date.now() - start,
    };
  }
}

export function normaliseUrl(input: string): URL {
  const text = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  const url = new URL(text);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only http and https addresses work.");
  return url;
}

/** Run async work over a list with a fixed number in flight. */
export async function mapLimit<T, R>(items: T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await work(items[i] as T);
    }
  });
  await Promise.all(workers);
  return results;
}
