import { test } from "node:test";
import assert from "node:assert/strict";
import { generateJsonLd, validateJsonLd } from "../src/tools/json-ld.js";

test("FAQPage shortcut builds Question and Answer nodes", () => {
  const json = generateJsonLd("FAQPage", { faqs: [{ question: "Do you quote first?", answer: "Yes." }] });
  assert.equal(json["@type"], "FAQPage");
  assert.deepEqual(validateJsonLd(json), []);
});

test("BreadcrumbList positions start at 1", () => {
  const json = generateJsonLd("BreadcrumbList", { items: [{ name: "Home", url: "https://a.example/" }, { name: "Blog" }] });
  const list = json.itemListElement as { position: number }[];
  assert.deepEqual(list.map((i) => i.position), [1, 2]);
});

test("LocalBusiness without an address is an error", () => {
  const issues = validateJsonLd({ "@context": "https://schema.org", "@type": "LocalBusiness", name: "Acme" });
  assert.ok(issues.some((i) => i.level === "error" && /address/.test(i.message)));
});

test("string addresses become PostalAddress", () => {
  const json = generateJsonLd("LocalBusiness", { name: "Acme", address: "1 Main Street" });
  assert.equal((json.address as Record<string, string>)["@type"], "PostalAddress");
});

test("broken JSON is reported, not thrown", () => {
  const issues = validateJsonLd("{ nope");
  assert.equal(issues[0]?.level, "error");
});

test("handles @graph and warns on relative urls", () => {
  const issues = validateJsonLd({
    "@context": "https://schema.org",
    "@graph": [{ "@type": "Organization", name: "A", url: "/home", logo: "https://a.example/l.png", sameAs: [] }],
  });
  assert.ok(issues.some((i) => /absolute/.test(i.message)));
});

test("unknown type is refused when generating", () => {
  assert.throws(() => generateJsonLd("Spaceship", {}));
});
