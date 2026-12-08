import type { ZodRawShape } from "zod";

/** What every tool returns: readable text for the model, and the same facts as data for scripts. */
export interface ToolResult {
  text: string;
  data?: unknown;
}

/** One free tool. One file per tool, each exports a value of this shape. */
export interface Tool {
  name: string;
  title: string;
  description: string;
  inputShape: ZodRawShape;
  run(input: Record<string, unknown>): Promise<ToolResult>;
}
