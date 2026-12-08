import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, join } from "node:path";
import sharp from "sharp";
import { compressImage } from "../src/tools/compress-image.js";

async function makeImage(dir: string): Promise<string> {
  const path = join(dir, "big.png");
  await sharp({ create: { width: 1600, height: 1000, channels: 3, background: { r: 200, g: 60, b: 20 } } })
    .png()
    .toFile(path);
  return path;
}

test("resizes to fit, converts to webp and leaves the original alone", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kmcp-img-"));
  const input = await makeImage(dir);
  const result = await compressImage(input, { maxWidth: 800, format: "webp", quality: 80 });
  assert.equal(result.width, 800);
  assert.equal(result.height, 500);
  assert.ok(result.output.endsWith(".webp"));
  assert.ok(existsSync(input));
  assert.ok(result.afterBytes < result.beforeBytes);
});

test("never enlarges a small image", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kmcp-img-"));
  const input = await makeImage(dir);
  const result = await compressImage(input, { maxWidth: 4000, format: "jpeg", quality: 70 });
  assert.equal(result.width, 1600);
  assert.ok(result.output.endsWith(".jpg"));
});

test("keep leaves the format as it was", async () => {
  const dir = mkdtempSync(join(tmpdir(), "kmcp-img-"));
  const input = await makeImage(dir);
  const result = await compressImage(input, { format: "keep", quality: 80, outDir: join(dir, "out") });
  assert.equal(basename(result.output), "big.png");
  assert.equal(basename(dirname(result.output)), "out");
});
