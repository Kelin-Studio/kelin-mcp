import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { renderBrief } from "../src/tools/write-project-brief.js";
import { renderAgentsMd, scanProject } from "../src/tools/generate-agents-md.js";
import { buildLlmsTxt, parseSitemap, renderLlmsTxt } from "../src/tools/generate-llms-txt.js";
import { GOOD_PAGE, startSite } from "./helpers.js";

test("brief lists what is missing as questions and invents no price", () => {
  const { markdown, questions } = renderBrief({ company: "Acme", project: "CRM for sales", goal: "One list of every lead" });
  assert.match(markdown, /# CRM for sales/);
  assert.match(markdown, /## Still to confirm/);
  assert.ok(questions.some((q) => /budget/i.test(q)));
  assert.doesNotMatch(markdown, /S\$|SGD|\$\d/);
});

test("a complete brief has nothing left to confirm", () => {
  const { questions } = renderBrief({
    company: "A",
    project: "B",
    goal: "g",
    users: ["u"],
    scope: ["s"],
    systems: ["x"],
    timeline: "Q1",
    budget: "tbc",
    successMeasures: ["m"],
  });
  assert.deepEqual(questions, []);
});

test("agents.md renders only the sections given", () => {
  const md = renderAgentsMd({ name: "Acme", commands: [{ label: "build", command: "make" }] });
  assert.match(md, /## Commands/);
  assert.doesNotMatch(md, /## Rules/);
});

test("scanProject reads package.json and the lockfile", () => {
  const dir = mkdtempSync(join(tmpdir(), "kmcp-"));
  writeFileSync(join(dir, "package.json"), JSON.stringify({ name: "demo", scripts: { test: "vitest", build: "tsc" } }));
  writeFileSync(join(dir, "pnpm-lock.yaml"), "");
  const facts = scanProject(dir);
  assert.equal(facts.name, "demo");
  assert.deepEqual(facts.commands?.map((c) => c.command), ["pnpm test", "pnpm build"]);
  assert.ok(facts.testing?.[0]?.includes("pnpm test"));
});

test("sitemap parser handles urlset and index", () => {
  assert.deepEqual(parseSitemap("<urlset><url><loc>https://a.example/x</loc></url></urlset>").urls, ["https://a.example/x"]);
  assert.deepEqual(parseSitemap("<sitemapindex><sitemap><loc>https://a.example/s.xml</loc></sitemap></sitemapindex>").children, [
    "https://a.example/s.xml",
  ]);
});

test("llms.txt follows the format: H1, blockquote, H2 lists", () => {
  const txt = renderLlmsTxt({
    name: "Acme",
    summary: "Plumbers.",
    sections: [{ heading: "Docs", entries: [{ title: "Start", url: "https://a.example/start", description: "How to begin" }] }],
  });
  assert.equal(txt, "# Acme\n\n> Plumbers.\n\n## Docs\n\n- [Start](https://a.example/start): How to begin\n");
});

test("llms.txt generator falls back to home page links when there is no sitemap", async () => {
  const site = await startSite({
    "/": { body: GOOD_PAGE },
    "/services": { body: "<html><head><title>Services</title><meta name='description' content='What we fix'></head><body><h1>Services</h1></body></html>" },
  });
  try {
    const { markdown, pages } = await buildLlmsTxt(site.origin, 10);
    assert.ok(pages >= 2);
    assert.match(markdown, /^# /);
    assert.match(markdown, /> Acme Plumbing clears blocked drains/);
    assert.match(markdown, /\[Services\]\(http:\/\/127\.0\.0\.1:\d+\/services\): What we fix/);
  } finally {
    site.server.close();
  }
});
