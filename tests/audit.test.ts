import { test } from "node:test";
import assert from "node:assert/strict";
import { auditPage, auditSite } from "../src/tools/audit-website.js";
import { GOOD_PAGE, startSite } from "./helpers.js";

const ok = { status: 200, redirects: 0, bytes: 2048, ms: 120, xRobots: "" };

test("a complete page passes the page checks", () => {
  const checks = auditPage(GOOD_PAGE, "https://acme.example/", ok);
  const bad = checks.filter((c) => c.status === "fail" || c.status === "warn");
  assert.deepEqual(bad, []);
});

test("an empty page fails title, description, h1 and viewport", () => {
  const checks = auditPage("<html><body></body></html>", "http://x.example/", ok);
  const failed = checks.filter((c) => c.status === "fail").map((c) => c.id);
  for (const id of ["https", "title", "description", "h1", "viewport", "og-image"]) assert.ok(failed.includes(id), id);
});

test("noindex is caught from the meta tag and the header", () => {
  const meta = auditPage('<meta name="robots" content="noindex">', "https://a.example/", ok);
  assert.equal(meta.find((c) => c.id === "indexable")?.status, "fail");
  const header = auditPage("<html></html>", "https://a.example/", { ...ok, xRobots: "noindex, nofollow" });
  assert.equal(header.find((c) => c.id === "indexable")?.status, "fail");
});

test("broken JSON-LD is a failure and a missing alt is a warning", () => {
  const html = '<script type="application/ld+json">{bad</script><img src="a.jpg">';
  const checks = auditPage(html, "https://a.example/", ok);
  assert.equal(checks.find((c) => c.id === "json-ld")?.status, "fail");
  assert.equal(checks.find((c) => c.id === "image-alt")?.status, "warn");
});

test("site audit reads robots, sitemap and llms.txt over HTTP", async () => {
  const { origin, server } = await startSite({
    "/": { body: GOOD_PAGE },
    "/robots.txt": { type: "text/plain", body: "User-agent: *\nAllow: /\nSitemap: https://acme.example/sitemap.xml\n" },
    "/sitemap.xml": { type: "application/xml", body: "<urlset></urlset>" },
    "/llms.txt": { type: "text/plain", body: "# Acme\n\n> Plumbers.\n" },
  });
  try {
    const result = await auditSite(origin);
    const byId = Object.fromEntries(result.checks.map((c) => [c.id, c.status]));
    assert.equal(byId["robots-txt"], "pass");
    assert.equal(byId["robots-sitemap"], "pass");
    assert.equal(byId.sitemap, "pass");
    assert.equal(byId["llms-txt"], "pass");
  } finally {
    server.close();
  }
});

test("a single page app shell served at /llms.txt does not count", async () => {
  const { origin, server } = await startSite({ "/": { body: GOOD_PAGE }, "/llms.txt": { body: "<!doctype html><html></html>" } });
  try {
    const result = await auditSite(origin);
    assert.equal(result.checks.find((c) => c.id === "llms-txt")?.status, "warn");
  } finally {
    server.close();
  }
});
