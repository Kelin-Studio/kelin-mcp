import { z } from "zod";
import type { Tool } from "../lib/types.js";

/**
 * Builds and checks schema.org JSON-LD. Property names come from schema.org. The "needed" and
 * "recommended" lists follow Google's structured data guidelines for each type, so a block that
 * passes here is eligible for the matching rich result. Only common types are covered.
 */

type Json = Record<string, unknown>;

interface Rule {
  needed: string[];
  recommended: string[];
}

export const RULES: Record<string, Rule> = {
  Organization: { needed: [], recommended: ["name", "url", "logo", "sameAs"] },
  LocalBusiness: { needed: ["name", "address"], recommended: ["telephone", "openingHours", "geo", "url", "image"] },
  WebSite: { needed: [], recommended: ["name", "url"] },
  WebPage: { needed: [], recommended: ["name", "url", "description"] },
  Article: { needed: [], recommended: ["headline", "image", "datePublished", "dateModified", "author"] },
  Product: { needed: ["name"], recommended: ["image", "description", "offers", "aggregateRating", "review"] },
  FAQPage: { needed: ["mainEntity"], recommended: [] },
  BreadcrumbList: { needed: ["itemListElement"], recommended: [] },
  Service: { needed: ["name"], recommended: ["description", "provider", "areaServed", "serviceType"] },
  Person: { needed: ["name"], recommended: ["url", "jobTitle", "sameAs"] },
  Event: { needed: ["name", "startDate", "location"], recommended: ["endDate", "description", "image", "offers"] },
};

export const TYPES = Object.keys(RULES);

function clean(value: Json): Json {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined && v !== null && v !== ""));
}

/** Shortcuts so an agent can pass plain lists for the two shapes people get wrong most. */
function expand(type: string, data: Json): Json {
  const out: Json = { ...data };
  if (type === "FAQPage" && Array.isArray(out.faqs)) {
    out.mainEntity = (out.faqs as { question: string; answer: string }[]).map((f) => ({
      "@type": "Question",
      name: f.question,
      acceptedAnswer: { "@type": "Answer", text: f.answer },
    }));
    delete out.faqs;
  }
  if (type === "BreadcrumbList" && Array.isArray(out.items)) {
    out.itemListElement = (out.items as { name: string; url?: string }[]).map((item, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: item.name,
      ...(item.url ? { item: item.url } : {}),
    }));
    delete out.items;
  }
  if (type === "LocalBusiness" && typeof out.address === "string") {
    out.address = { "@type": "PostalAddress", streetAddress: out.address };
  }
  return out;
}

export function generateJsonLd(type: string, data: Json): Json {
  if (!(type in RULES)) throw new Error(`Type ${type} is not covered. Use one of: ${TYPES.join(", ")}.`);
  return clean({ "@context": "https://schema.org", "@type": type, ...expand(type, data) });
}

export interface Issue {
  level: "error" | "warning";
  type: string;
  message: string;
}

function typesOf(node: Json): string[] {
  const t = node["@type"];
  return typeof t === "string" ? [t] : Array.isArray(t) ? t.filter((x): x is string => typeof x === "string") : [];
}

function flatten(value: unknown): Json[] {
  if (Array.isArray(value)) return value.flatMap(flatten);
  if (value && typeof value === "object") {
    const node = value as Json;
    const graph = node["@graph"];
    return Array.isArray(graph) ? graph.flatMap(flatten) : [node];
  }
  return [];
}

export function validateJsonLd(input: string | unknown): Issue[] {
  let parsed: unknown = input;
  if (typeof input === "string") {
    try {
      parsed = JSON.parse(input);
    } catch (error) {
      return [{ level: "error", type: "JSON", message: `Not valid JSON: ${(error as Error).message}.` }];
    }
  }
  const nodes = flatten(parsed);
  if (nodes.length === 0) return [{ level: "error", type: "JSON-LD", message: "No object found." }];

  const issues: Issue[] = [];
  for (const node of nodes) {
    const context = node["@context"];
    if (context !== undefined && !String(JSON.stringify(context)).includes("schema.org")) {
      issues.push({ level: "warning", type: "context", message: "@context is not schema.org." });
    }
    const types = typesOf(node);
    if (types.length === 0) {
      issues.push({ level: "error", type: "unknown", message: "Object has no @type." });
      continue;
    }
    for (const type of types) {
      const rule = RULES[type];
      if (!rule) {
        issues.push({ level: "warning", type, message: `${type} is not checked here, only its syntax.` });
        continue;
      }
      for (const key of rule.needed) {
        if (node[key] === undefined || node[key] === "") issues.push({ level: "error", type, message: `${type} needs ${key}.` });
      }
      for (const key of rule.recommended) {
        if (node[key] === undefined || node[key] === "") issues.push({ level: "warning", type, message: `${type} should have ${key}.` });
      }
      if (type === "FAQPage" && Array.isArray(node.mainEntity)) {
        (node.mainEntity as Json[]).forEach((q, i) => {
          const answer = q.acceptedAnswer as Json | undefined;
          if (!q.name || !answer || !answer.text) issues.push({ level: "error", type, message: `Question ${i + 1} needs name and acceptedAnswer.text.` });
        });
      }
      if (type === "BreadcrumbList" && Array.isArray(node.itemListElement)) {
        (node.itemListElement as Json[]).forEach((item, i) => {
          if (item.position === undefined || !item.name) issues.push({ level: "error", type, message: `Breadcrumb ${i + 1} needs position and name.` });
        });
      }
      for (const key of ["url", "logo", "image", "sameAs"]) {
        const v = node[key];
        const values = Array.isArray(v) ? v : [v];
        for (const item of values) {
          if (typeof item === "string" && !/^https?:\/\//.test(item)) issues.push({ level: "warning", type, message: `${key} should be an absolute https address, found "${item}".` });
        }
      }
    }
  }
  return issues;
}

export const generateJsonLdTool: Tool = {
  name: "generate_json_ld",
  title: "Generate JSON-LD",
  description: `Build schema.org JSON-LD for a page. Types: ${TYPES.join(", ")}. Pass the schema.org properties as data. FAQPage takes faqs [{question, answer}], BreadcrumbList takes items [{name, url}]. Returns the object and a script tag. Runs locally.`,
  inputShape: {
    type: z.enum(TYPES as [string, ...string[]]),
    data: z.record(z.unknown()).describe("schema.org properties, for example {name, url, logo}"),
  },
  async run(input) {
    const json = generateJsonLd(String(input.type), input.data as Json);
    const issues = validateJsonLd(json);
    const script = `<script type="application/ld+json">\n${JSON.stringify(json, null, 2)}\n</script>`;
    const notes = issues.length ? `\n\nChecks:\n${issues.map((i) => `${i.level}: ${i.message}`).join("\n")}` : "\n\nChecks: all needed and recommended properties present.";
    return { text: script + notes, data: { json, issues } };
  },
};

export const validateJsonLdTool: Tool = {
  name: "validate_json_ld",
  title: "Check JSON-LD",
  description:
    "Check a JSON-LD block: valid JSON, a schema.org @context and @type, the properties Google needs for rich results on common types, and absolute addresses. Paste the JSON, with or without the script tag. Runs locally.",
  inputShape: { jsonld: z.string().describe("The JSON-LD text, or a whole script tag") },
  async run(input) {
    const text = String(input.jsonld).replace(/^\s*<script[^>]*>/i, "").replace(/<\/script>\s*$/i, "");
    const issues = validateJsonLd(text);
    const body = issues.length === 0 ? "No problems found." : issues.map((i) => `${i.level}: ${i.message}`).join("\n");
    return { text: body, data: { ok: !issues.some((i) => i.level === "error"), issues } };
  },
};
