import { z } from "zod";
import type { Tool } from "../lib/types.js";
import { fetchText, mapLimit, normaliseUrl } from "../lib/http.js";
import { readPage } from "../lib/page.js";

/**
 * Builds an llms.txt (https://llmstxt.org) for a site: an H1 with the name, a blockquote summary,
 * then H2 sections of links with a short description each. Pages come from sitemap.xml, falling
 * back to the links on the home page.
 */

export interface LlmsEntry {
  title: string;
  url: string;
  description?: string;
}

export interface LlmsInput {
  name: string;
  summary: string;
  sections: { heading: string; entries: LlmsEntry[] }[];
  optional?: LlmsEntry[];
}

export function renderLlmsTxt(input: LlmsInput): string {
  const line = (e: LlmsEntry) => `- [${e.title}](${e.url})${e.description ? `: ${e.description}` : ""}`;
  const out = [`# ${input.name}`, "", `> ${input.summary}`, ""];
  for (const section of input.sections) {
    if (section.entries.length === 0) continue;
    out.push(`## ${section.heading}`, "", ...section.entries.map(line), "");
  }
  if (input.optional && input.optional.length > 0) out.push("## Optional", "", ...input.optional.map(line), "");
  return out.join("\n").trimEnd() + "\n";
}

export function parseSitemap(xml: string): { urls: string[]; children: string[] } {
  const locs = (block: string) => [...block.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)].map((m) => m[1] as string);
  if (/<sitemapindex/i.test(xml)) return { urls: [], children: locs(xml) };
  return { urls: locs(xml), children: [] };
}

function sectionFor(url: string): string {
  const first = new URL(url).pathname.split("/").filter(Boolean)[0];
  if (!first) return "Main pages";
  const words = first.replace(/[-_]+/g, " ");
  return words.charAt(0).toUpperCase() + words.slice(1);
}

async function sitemapUrls(origin: string, limit: number): Promise<string[]> {
  const found: string[] = [];
  const queue = [new URL("/sitemap.xml", origin).toString()];
  let fetched = 0;
  while (queue.length > 0 && found.length < limit && fetched < 12) {
    const next = queue.shift() as string;
    fetched += 1;
    try {
      const res = await fetchText(next, 10000);
      if (res.status !== 200) continue;
      const parsed = parseSitemap(res.body);
      found.push(...parsed.urls);
      queue.push(...parsed.children);
    } catch {
      /* a missing sitemap is fine, the home page links are the fallback */
    }
  }
  return found;
}

export async function buildLlmsTxt(address: string, maxPages: number): Promise<{ markdown: string; pages: number }> {
  const start = normaliseUrl(address);
  const home = await fetchText(start.toString());
  const origin = new URL(home.url).origin;
  const homeFacts = readPage(home.body);

  let urls = await sitemapUrls(origin, maxPages * 3);
  if (urls.length === 0) {
    urls = homeFacts.links
      .filter((href) => href && !href.startsWith("#") && !/^(mailto|tel|javascript):/i.test(href))
      .map((href) => new URL(href, home.url).toString());
  }
  const unique = [...new Set([home.url, ...urls].map((u) => u.split("#")[0] as string))]
    .filter((u) => new URL(u).origin === origin && !/\.(png|jpe?g|webp|svg|pdf|xml|zip)$/i.test(u))
    .slice(0, maxPages);

  const entries = (
    await mapLimit<string, LlmsEntry | undefined>(unique, 6, async (url) => {
      try {
        const res = await fetchText(url, 10000);
        if (res.status !== 200) return undefined;
        const facts = readPage(res.body);
        const title = (facts.title || facts.h1[0] || url).replace(/\s+/g, " ");
        return { url, title, description: facts.description || undefined };
      } catch {
        return undefined;
      }
    })
  ).filter((e): e is LlmsEntry => e !== undefined);

  const grouped = new Map<string, LlmsEntry[]>();
  for (const entry of entries) {
    const heading = sectionFor(entry.url);
    grouped.set(heading, [...(grouped.get(heading) ?? []), entry]);
  }
  const sections = [...grouped.entries()]
    .map(([heading, list]) => ({ heading, entries: list }))
    .sort((a, b) => (a.heading === "Main pages" ? -1 : b.heading === "Main pages" ? 1 : a.heading.localeCompare(b.heading)));

  const name = homeFacts.og.site_name || homeFacts.title.split(/[|\-:]/)[0]?.trim() || new URL(origin).hostname;
  const summary = homeFacts.description || homeFacts.og.description || `Pages from ${new URL(origin).hostname}.`;
  return { markdown: renderLlmsTxt({ name, summary, sections }), pages: entries.length };
}

export const generateLlmsTxt: Tool = {
  name: "generate_llms_txt",
  title: "Generate llms.txt",
  description:
    "Build an llms.txt file for a live website by reading its sitemap and page titles and descriptions. Returns the file as Markdown, ready to save as /llms.txt. Fetches from your machine, no account.",
  inputShape: {
    url: z.string().describe("Site address, for example https://example.com"),
    maxPages: z.number().int().min(1).max(200).default(40).describe("Most pages to list"),
  },
  async run(input) {
    const { markdown, pages } = await buildLlmsTxt(String(input.url), Number(input.maxPages ?? 40));
    return { text: markdown, data: { pages, markdown } };
  },
};
