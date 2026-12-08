import { mkdirSync, statSync } from "node:fs";
import { basename, extname, join, dirname } from "node:path";
import { z } from "zod";
import sharp from "sharp";
import type { Tool } from "../lib/types.js";

/** Resize and recompress local images with sharp. Metadata (GPS, camera) is dropped, rotation is kept. */

type Format = "keep" | "webp" | "avif" | "jpeg" | "png";

export interface CompressOptions {
  maxWidth?: number;
  maxHeight?: number;
  format: Format;
  quality: number;
  outDir?: string;
}

export interface CompressResult {
  input: string;
  output: string;
  beforeBytes: number;
  afterBytes: number;
  width: number;
  height: number;
}

const EXTENSION: Record<Exclude<Format, "keep">, string> = { webp: ".webp", avif: ".avif", jpeg: ".jpg", png: ".png" };

function targetFormat(path: string, format: Format): Exclude<Format, "keep"> {
  if (format !== "keep") return format;
  const ext = extname(path).toLowerCase();
  if (ext === ".png") return "png";
  if (ext === ".webp") return "webp";
  if (ext === ".avif") return "avif";
  return "jpeg";
}

export async function compressImage(path: string, options: CompressOptions): Promise<CompressResult> {
  const format = targetFormat(path, options.format);
  const outDir = options.outDir ?? join(dirname(path), "compressed");
  mkdirSync(outDir, { recursive: true });
  const output = join(outDir, basename(path, extname(path)) + EXTENSION[format]);

  let pipeline = sharp(path).rotate();
  if (options.maxWidth || options.maxHeight) {
    pipeline = pipeline.resize({ width: options.maxWidth, height: options.maxHeight, fit: "inside", withoutEnlargement: true });
  }
  const q = options.quality;
  switch (format) {
    case "webp":
      pipeline = pipeline.webp({ quality: q });
      break;
    case "avif":
      pipeline = pipeline.avif({ quality: q });
      break;
    case "jpeg":
      pipeline = pipeline.jpeg({ quality: q, mozjpeg: true });
      break;
    case "png":
      pipeline = pipeline.png({ compressionLevel: 9, palette: q < 90 });
      break;
  }
  const info = await pipeline.toFile(output);
  return { input: path, output, beforeBytes: statSync(path).size, afterBytes: info.size, width: info.width, height: info.height };
}

const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;

export const compressImageTool: Tool = {
  name: "compress_image",
  title: "Compress and resize images",
  description:
    "Resize and recompress local image files to WebP, AVIF, JPEG or PNG, and report the size saved. Originals are never changed: results go to a compressed folder next to them, or to outDir. Strips camera and location metadata. Runs locally.",
  inputShape: {
    paths: z.array(z.string()).min(1).describe("Absolute paths of the images"),
    maxWidth: z.number().int().positive().optional().describe("Longest allowed width in pixels"),
    maxHeight: z.number().int().positive().optional(),
    format: z.enum(["keep", "webp", "avif", "jpeg", "png"]).default("webp"),
    quality: z.number().int().min(1).max(100).default(80),
    outDir: z.string().optional(),
  },
  async run(input) {
    const options: CompressOptions = {
      maxWidth: input.maxWidth as number | undefined,
      maxHeight: input.maxHeight as number | undefined,
      format: (input.format as Format | undefined) ?? "webp",
      quality: Number(input.quality ?? 80),
      outDir: input.outDir as string | undefined,
    };
    const results: CompressResult[] = [];
    for (const path of input.paths as string[]) results.push(await compressImage(path, options));
    const before = results.reduce((s, r) => s + r.beforeBytes, 0);
    const after = results.reduce((s, r) => s + r.afterBytes, 0);
    const lines = results.map((r) => `${basename(r.input)}: ${kb(r.beforeBytes)} to ${kb(r.afterBytes)} (${r.width}x${r.height}) at ${r.output}`);
    const saved = before === 0 ? 0 : Math.round((1 - after / before) * 100);
    lines.push("", `Total: ${kb(before)} to ${kb(after)}, ${saved}% smaller.`);
    return { text: lines.join("\n"), data: { results, savedPercent: saved } };
  },
};
