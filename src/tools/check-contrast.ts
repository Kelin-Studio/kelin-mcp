import { z } from "zod";
import type { Tool } from "../lib/types.js";

/**
 * WCAG 2.2 colour contrast, written from the success criteria 1.4.3, 1.4.6 and 1.4.11
 * and the definitions of relative luminance and contrast ratio.
 */

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

const NAMED: Record<string, string> = {
  black: "#000000",
  white: "#ffffff",
  red: "#ff0000",
  green: "#008000",
  blue: "#0000ff",
  yellow: "#ffff00",
  gray: "#808080",
  grey: "#808080",
  orange: "#ffa500",
  purple: "#800080",
};

/** Accepts #rgb, #rrggbb, rgb(r, g, b) and a few colour names. Alpha is ignored. */
export function parseColor(input: string): Rgb {
  const value = input.trim().toLowerCase();
  const named = NAMED[value];
  const text = named ?? value;
  const hex = /^#([0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})$/.exec(text);
  if (hex) {
    let digits = hex[1] as string;
    if (digits.length <= 4) digits = [...digits].map((c) => c + c).join("");
    return {
      r: parseInt(digits.slice(0, 2), 16),
      g: parseInt(digits.slice(2, 4), 16),
      b: parseInt(digits.slice(4, 6), 16),
    };
  }
  const rgb = /^rgba?\(\s*(\d{1,3})[\s,]+(\d{1,3})[\s,]+(\d{1,3})/.exec(text);
  if (rgb) {
    const [r, g, b] = [rgb[1], rgb[2], rgb[3]].map((n) => Math.min(255, Number(n))) as [number, number, number];
    return { r, g, b };
  }
  throw new Error(`Cannot read colour "${input}". Use #rgb, #rrggbb, rgb(r, g, b) or a basic colour name.`);
}

export function toHex({ r, g, b }: Rgb): string {
  return "#" + [r, g, b].map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
}

function channel(value: number): number {
  const s = value / 255;
  return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

export function relativeLuminance({ r, g, b }: Rgb): number {
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

export interface Verdict {
  ratio: number;
  aaNormalText: boolean;
  aaLargeText: boolean;
  aaaNormalText: boolean;
  aaaLargeText: boolean;
  aaUiComponents: boolean;
}

export function evaluate(foreground: Rgb, background: Rgb): Verdict {
  const ratio = contrastRatio(foreground, background);
  return {
    ratio: Math.round(ratio * 100) / 100,
    aaNormalText: ratio >= 4.5,
    aaLargeText: ratio >= 3,
    aaaNormalText: ratio >= 7,
    aaaLargeText: ratio >= 4.5,
    aaUiComponents: ratio >= 3,
  };
}

/**
 * Nearest passing foreground: mix the foreground toward black or white, whichever
 * direction reaches the target ratio with the smaller change. Returns undefined if neither can.
 */
export function suggestForeground(foreground: Rgb, background: Rgb, target: number): Rgb | undefined {
  const candidates: Rgb[] = [];
  for (const end of [{ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 }]) {
    if (contrastRatio(end, background) < target) continue;
    let low = 0;
    let high = 1;
    for (let i = 0; i < 24; i++) {
      const mid = (low + high) / 2;
      const mixed = mix(foreground, end, mid);
      if (contrastRatio(mixed, background) >= target) high = mid;
      else low = mid;
    }
    // Colours are whole numbers, so nudge toward the end colour until the rounded colour really passes.
    let t = high;
    let result = roundRgb(mix(foreground, end, t));
    while (contrastRatio(result, background) < target && t < 1) {
      t = Math.min(1, t + 0.002);
      result = roundRgb(mix(foreground, end, t));
    }
    candidates.push(result);
  }
  candidates.sort((x, y) => distance(x, foreground) - distance(y, foreground));
  return candidates[0];
}

function roundRgb({ r, g, b }: Rgb): Rgb {
  return { r: Math.round(r), g: Math.round(g), b: Math.round(b) };
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return { r: a.r + (b.r - a.r) * t, g: a.g + (b.g - a.g) * t, b: a.b + (b.b - a.b) * t };
}

function distance(a: Rgb, b: Rgb): number {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

export const checkContrast: Tool = {
  name: "check_contrast",
  title: "Check colour contrast",
  description:
    "Check the WCAG 2.2 contrast ratio between a text colour and a background colour, for normal text, large text and interface components, and suggest the closest text colour that passes AA. Runs locally.",
  inputShape: {
    foreground: z.string().describe("Text colour, for example #777777 or rgb(119, 119, 119)"),
    background: z.string().describe("Background colour, for example #ffffff"),
    target: z.enum(["AA", "AAA"]).default("AA").describe("Level to suggest a fix for, for normal text"),
  },
  async run(input) {
    const fg = parseColor(String(input.foreground));
    const bg = parseColor(String(input.background));
    const level = input.target === "AAA" ? 7 : 4.5;
    const verdict = evaluate(fg, bg);
    const passes = verdict.ratio >= level;
    const suggestion = passes ? undefined : suggestForeground(fg, bg, level);
    const yes = (ok: boolean) => (ok ? "pass" : "fail");
    const lines = [
      `${toHex(fg)} on ${toHex(bg)}: ${verdict.ratio}:1`,
      `AA normal text (4.5): ${yes(verdict.aaNormalText)}`,
      `AA large text (3): ${yes(verdict.aaLargeText)}`,
      `AAA normal text (7): ${yes(verdict.aaaNormalText)}`,
      `AAA large text (4.5): ${yes(verdict.aaaLargeText)}`,
      `AA interface components (3): ${yes(verdict.aaUiComponents)}`,
    ];
    if (suggestion) {
      lines.push(
        `Closest text colour that reaches ${level}:1: ${toHex(suggestion)} (${contrastRatio(suggestion, bg).toFixed(2)}:1)`,
      );
    } else if (!passes) {
      lines.push(`No text colour reaches ${level}:1 on this background. Change the background.`);
    }
    return {
      text: lines.join("\n"),
      data: { foreground: toHex(fg), background: toHex(bg), ...verdict, suggestion: suggestion ? toHex(suggestion) : null },
    };
  },
};
