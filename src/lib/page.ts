import { parse, type HTMLElement } from "node-html-parser";

/** The parts of a page the audit and the llms.txt generator read. */
export interface PageFacts {
  title: string;
  description: string;
  canonical: string;
  lang: string;
  viewport: string;
  robotsMeta: string;
  h1: string[];
  headings: number[];
  imagesTotal: number;
  imagesMissingAlt: number;
  og: Record<string, string>;
  twitter: Record<string, string>;
  hreflangCount: number;
  jsonLd: { raw: string; value?: unknown; error?: string }[];
  links: string[];
}

function attr(el: HTMLElement | null, name: string): string {
  return el?.getAttribute(name)?.trim() ?? "";
}

export function readPage(html: string): PageFacts {
  const root = parse(html, { comment: false });
  const metaContent = (selector: string) => attr(root.querySelector(selector), "content");

  const og: Record<string, string> = {};
  const twitter: Record<string, string> = {};
  for (const meta of root.querySelectorAll("meta")) {
    const key = meta.getAttribute("property") ?? meta.getAttribute("name") ?? "";
    const content = meta.getAttribute("content")?.trim() ?? "";
    if (key.startsWith("og:")) og[key.slice(3)] = content;
    if (key.startsWith("twitter:")) twitter[key.slice(8)] = content;
  }

  const images = root.querySelectorAll("img");
  const headings = root.querySelectorAll("h1, h2, h3, h4, h5, h6").map((h) => Number(h.tagName.slice(1)));

  const jsonLd = root.querySelectorAll('script[type="application/ld+json"]').map((script) => {
    const raw = script.textContent.trim();
    try {
      return { raw, value: JSON.parse(raw) as unknown };
    } catch (error) {
      return { raw, error: (error as Error).message };
    }
  });

  return {
    title: root.querySelector("title")?.textContent.trim() ?? "",
    description: metaContent('meta[name="description"]'),
    canonical: attr(root.querySelector('link[rel="canonical"]'), "href"),
    lang: attr(root.querySelector("html"), "lang"),
    viewport: metaContent('meta[name="viewport"]'),
    robotsMeta: metaContent('meta[name="robots"]'),
    h1: root.querySelectorAll("h1").map((h) => h.textContent.replace(/\s+/g, " ").trim()),
    headings,
    imagesTotal: images.length,
    imagesMissingAlt: images.filter((img) => img.getAttribute("alt") === undefined).length,
    og,
    twitter,
    hreflangCount: root.querySelectorAll('link[rel="alternate"][hreflang]').length,
    jsonLd,
    links: root.querySelectorAll("a[href]").map((a) => a.getAttribute("href") ?? ""),
  };
}
