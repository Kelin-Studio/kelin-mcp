import { test } from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, evaluate, parseColor, suggestForeground, toHex } from "../src/tools/check-contrast.js";

test("black on white is 21:1", () => {
  assert.equal(evaluate(parseColor("#000"), parseColor("#fff")).ratio, 21);
});

test("#777 on white is the well known near miss", () => {
  const v = evaluate(parseColor("#777777"), parseColor("#ffffff"));
  assert.equal(v.ratio, 4.48);
  assert.equal(v.aaNormalText, false);
  assert.equal(v.aaLargeText, true);
});

test("parses rgb() and names", () => {
  assert.deepEqual(parseColor("rgb(255, 0, 0)"), { r: 255, g: 0, b: 0 });
  assert.equal(toHex(parseColor("white")), "#ffffff");
});

test("rejects unreadable colours", () => {
  assert.throws(() => parseColor("not a colour"));
});

test("suggestion reaches the target and stays close to the original", () => {
  const bg = parseColor("#ffffff");
  const fixed = suggestForeground(parseColor("#777777"), bg, 4.5);
  assert.ok(fixed);
  assert.ok(contrastRatio(fixed, bg) >= 4.5);
  assert.equal(toHex(fixed), "#767676");
});

test("no suggestion when the background cannot reach the target", () => {
  assert.equal(suggestForeground(parseColor("#888"), parseColor("#808080"), 7), undefined);
});
