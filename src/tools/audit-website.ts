import { z } from "zod";
import type { Tool } from "../lib/types.js";
import { fetchText, normaliseUrl } from "../lib/http.js";
import { readPage } from "../lib/page.js";

/**
 * A light website audit: fetches the page, robots.txt, the sitemap and llms.txt and checks what
 * search engines and AI assistants read first. No browser, no account. It does not measure
 * rendering speed or run JavaScript, so a page built entirely in the browser will look empty here.
 */

export type Status = "pass" | "warn" | "fail" | "info";

export interface Check {
  id: string;
  status: Status;
  message: string;
}

const check = (id: string, status: Status, message: string): Check => ({ id, status, message });

export function auditPage(html: string, finalUrl: string, extra: { status: number; redirects: number; bytes: number; ms: number; xRobots: string }): Check[] {
  const page = readPage(html);
  const checks: Check[] = [];

  checks.push(
    extra.status === 200
      ? check("status", "pass", "Page returns 200.")
      : check("status", "fail", `Page returns ${extra.status}.`),
  );
  checks.push(
    finalUrl.startsWith("https://")
      ? check("https", "pass", "Served over https.")
      : check("https", "fail", "Not served over https."),
  );
  if (extra.redirects > 1) checks.push(check("redirects", "warn", `${extra.redirects} redirects before the page. Aim for one at most.`));
  checks.push(check("response-time", extra.ms > 1500 ? "warn" : "pass", `HTML arrived in ${extra.ms} ms (${Math.round(extra.bytes / 1024)} KB).`));

  const titleLength = page.title.length;
  checks.push(
    titleLength === 0
      ? check("title", "fail", "No title tag.")
      : titleLength > 65
        ? check("title", "warn", `Title is ${titleLength} characters, search results cut it near 60.`)
        : titleLength < 15
          ? check("title", "warn", `Title is only ${titleLength} characters.`)
          : check("title", "pass", `Title is ${titleLength} characters.`),
  );

  const descLength = page.description.length;
  checks.push(
    descLength === 0
      ? check("description", "fail", "No meta description.")
      : descLength > 165 || descLength < 70
        ? check("description", "warn", `Meta description is ${descLength} characters. 70 to 160 reads best.`)
        : check("description", "pass", `Meta description is ${descLength} characters.`),
  );

  checks.push(
    page.canonical
      ? check("canonical", /^https?:\/\//.test(page.canonical) ? "pass" : "warn", `Canonical is ${page.canonical}.`)
      : check("canonical", "warn", "No canonical link."),
  );
  checks.push(page.lang ? check("lang", "pass", `Language is ${page.lang}.`) : check("lang", "warn", "No lang on the html tag."));
  checks.push(page.viewport ? check("viewport", "pass", "Viewport tag set.") : check("viewport", "fail", "No viewport tag, phones show a shrunken page."));

  checks.push(
    page.h1.length === 1
      ? check("h1", "pass", `One h1: "${page.h1[0]}".`)
      : page.h1.length === 0
        ? check("h1", "fail", "No h1 in the HTML. If the page builds in the browser, crawlers may see nothing.")
        : check("h1", "warn", `${page.h1.length} h1 tags. Use one.`),
  );
  let skipped = 0;
  page.headings.forEach((level, i) => {
    const previous = page.headings[i - 1];
    if (previous !== undefined && level > previous + 1) skipped += 1;
  });
  if (skipped > 0) checks.push(check("heading-order", "warn", `${skipped} heading level skip${skipped > 1 ? "s" : ""}, for example h2 straight to h4.`));

  if (page.imagesTotal > 0) {
    checks.push(
      page.imagesMissingAlt === 0
        ? check("image-alt", "pass", `All ${page.imagesTotal} images have an alt attribute.`)
        : check("image-alt", "warn", `${page.imagesMissingAlt} of ${page.imagesTotal} images have no alt attribute.`),
    );
  }

  const noindex = /noindex/i.test(page.robotsMeta) || /noindex/i.test(extra.xRobots);
  checks.push(noindex ? check("indexable", "fail", "Page is set to noindex.") : check("indexable", "pass", "Page can be indexed."));

  for (const key of ["title", "description", "image", "url"]) {
    if (!page.og[key]) checks.push(check(`og-${key}`, key === "image" ? "fail" : "warn", `No og:${key}. Link previews in chat apps depend on it.`));
  }
  if (page.og.title && page.og.description && page.og.image && page.og.url) checks.push(check("open-graph", "pass", "Open Graph tags complete."));
  checks.push(page.twitter.card ? check("twitter-card", "pass", `Twitter card is ${page.twitter.card}.`) : check("twitter-card", "warn", "No twitter:card."));

  if (page.jsonLd.length === 0) {
    checks.push(check("json-ld", "warn", "No JSON-LD structured data."));
  } else {
    const broken = page.jsonLd.filter((block) => block.error);
    if (broken.length > 0) checks.push(check("json-ld", "fail", `${broken.length} JSON-LD block${broken.length > 1 ? "s" : ""} do not parse: ${broken[0]?.error}.`));
    else {
      const types = page.jsonLd.flatMap((block) => collectTypes(block.value));
      checks.push(check("json-ld", "pass", `JSON-LD parses. Types: ${[...new Set(types)].join(", ") || "none named"}.`));
    }
  }
  if (page.hreflangCount > 0) checks.push(check("hreflang", "info", `${page.hreflangCount} hreflang alternates.`));
  return checks;
}

function collectTypes(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(collectTypes);
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    const own = record["@type"];
    const types = typeof own === "string" ? [own] : Array.isArray(own) ? own.filter((t): t is string => typeof t === "string") : [];
    return [...types, ...Object.values(record).flatMap(collectTypes)];
  }
  return [];
}

async function probe(origin: string, path: string) {
  try {
    return await fetchText(new URL(path, origin).toString(), 10000);
  } catch {
    return undefined;
  }
}

export async function auditSite(address: string): Promise<{ url: string; checks: Check[]; score: number }> {
  const target = normaliseUrl(address);
  const page = await fetchText(target.toString());
  const checks = auditPage(page.body, page.url, {
    status: page.status,
    redirects: page.redirects,
    bytes: page.bytes,
    ms: page.ms,
    xRobots: page.headers.get("x-robots-tag") ?? "",
  });
  const origin = new URL(page.url).origin;
  const [robots, sitemap, llms] = await Promise.all([probe(origin, "/robots.txt"), probe(origin, "/sitemap.xml"), probe(origin, "/llms.txt")]);

  if (!robots || robots.status !== 200) checks.push(check("robots-txt", "warn", "No robots.txt."));
  else {
    const blocksAll = /user-agent:\s*\*\s*[\r\n]+(?:[^\r\n]*[\r\n]+)*?\s*disallow:\s*\/\s*$/im.test(robots.body);
    checks.push(blocksAll ? check("robots-txt", "fail", "robots.txt blocks every crawler.") : check("robots-txt", "pass", "robots.txt found."));
    checks.push(/^sitemap:/im.test(robots.body) ? check("robots-sitemap", "pass", "robots.txt names a sitemap.") : check("robots-sitemap", "warn", "robots.txt does not name a sitemap."));
  }
  const sitemapOk = sitemap && sitemap.status === 200 && /<(urlset|sitemapindex)/i.test(sitemap.body);
  checks.push(sitemapOk ? check("sitemap", "pass", "sitemap.xml found.") : check("sitemap", "warn", "No sitemap.xml at the usual address."));
  const llmsOk = llms && llms.status === 200 && !/html/i.test(llms.headers.get("content-type") ?? "") && llms.body.trimStart().startsWith("#");
  checks.push(llmsOk ? check("llms-txt", "pass", "llms.txt found.") : check("llms-txt", "warn", "No llms.txt. AI assistants read it first when it exists."));

  const scored = checks.filter((c) => c.status !== "info");
  const score = Math.round((scored.filter((c) => c.status === "pass").length / Math.max(1, scored.length)) * 100);
  return { url: page.url, checks, score };
}

export const auditWebsite: Tool = {
  name: "audit_website",
  title: "Audit a website",
  description:
    "Check a page for what search engines and AI assistants read first: title, description, headings, images, Open Graph, JSON-LD, robots.txt, sitemap and llms.txt. Fetches over plain HTTP from your machine, no browser and no account.",
  inputShape: { url: z.string().describe("Page address, for example https://example.com/") },
  async run(input) {
    const { url, checks, score } = await auditSite(String(input.url));
    const order: Status[] = ["fail", "warn", "pass", "info"];
    const lines = [`Audit of ${url}: ${score}% of checks pass`, ""];
    for (const status of order) {
      for (const c of checks.filter((x) => x.status === status)) lines.push(`${status.toUpperCase().padEnd(4)} ${c.message}`);
    }
    return { text: lines.join("\n"), data: { url, score, checks } };
  },
};
