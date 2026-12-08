import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";
import type { Tool } from "../lib/types.js";

/**
 * Writes an AGENTS.md (https://agents.md): the plain file coding agents read before they touch a
 * repository. Give it the facts, or point it at a folder and it reads package.json.
 */

export interface AgentsInput {
  name: string;
  description?: string;
  setup?: string[];
  commands?: { label: string; command: string }[];
  conventions?: string[];
  testing?: string[];
  rules?: string[];
}

export function renderAgentsMd(input: AgentsInput): string {
  const out = [`# AGENTS.md`, "", `## ${input.name}`, ""];
  if (input.description) out.push(input.description, "");
  if (input.setup?.length) out.push("## Setup", "", ...input.setup.map((s) => `- ${s}`), "");
  if (input.commands?.length) {
    out.push("## Commands", "", ...input.commands.map((c) => `- ${c.label}: \`${c.command}\``), "");
  }
  if (input.conventions?.length) out.push("## Code style", "", ...input.conventions.map((s) => `- ${s}`), "");
  if (input.testing?.length) out.push("## Testing", "", ...input.testing.map((s) => `- ${s}`), "");
  if (input.rules?.length) out.push("## Rules", "", ...input.rules.map((s) => `- ${s}`), "");
  return out.join("\n").trimEnd() + "\n";
}

/** Reads package.json and lockfiles in a folder and returns what an agent needs to run the project. */
export function scanProject(dir: string): AgentsInput {
  const packagePath = join(dir, "package.json");
  if (!existsSync(packagePath)) throw new Error(`No package.json in ${dir}. Pass the facts yourself instead.`);
  const pkg = JSON.parse(readFileSync(packagePath, "utf8")) as {
    name?: string;
    description?: string;
    scripts?: Record<string, string>;
  };
  const manager = existsSync(join(dir, "pnpm-lock.yaml"))
    ? "pnpm"
    : existsSync(join(dir, "yarn.lock"))
      ? "yarn"
      : existsSync(join(dir, "bun.lockb")) || existsSync(join(dir, "bun.lock"))
        ? "bun"
        : "npm";
  const run = (script: string) => (manager === "npm" ? `npm run ${script}` : `${manager} ${script}`);
  const scripts = pkg.scripts ?? {};
  const commands = Object.keys(scripts).map((s) => ({ label: s, command: run(s) }));
  const conventions: string[] = [];
  if (existsSync(join(dir, "tsconfig.json"))) conventions.push("TypeScript. Keep types strict and avoid any.");
  if (existsSync(join(dir, ".prettierrc")) || existsSync(join(dir, "prettier.config.js"))) conventions.push("Format with Prettier before committing.");
  const testing = scripts.test ? [`Run \`${run("test")}\` before finishing a change and fix failures you cause.`] : [];
  return {
    name: pkg.name ?? "Project",
    description: pkg.description,
    setup: [`Install dependencies with \`${manager} install\`.`],
    commands,
    conventions,
    testing,
  };
}

export const generateAgentsMd: Tool = {
  name: "generate_agents_md",
  title: "Generate AGENTS.md",
  description:
    "Write an AGENTS.md for a repository, the file coding agents read first. Give it a project folder to read package.json and lockfiles, or pass the name, commands and rules yourself. Runs locally.",
  inputShape: {
    directory: z.string().optional().describe("Project folder to scan. Reads package.json, lockfiles and tsconfig."),
    name: z.string().optional(),
    description: z.string().optional(),
    setup: z.array(z.string()).optional(),
    commands: z.array(z.object({ label: z.string(), command: z.string() })).optional(),
    conventions: z.array(z.string()).optional(),
    testing: z.array(z.string()).optional(),
    rules: z.array(z.string()).optional().describe("Hard rules, for example never edit generated files"),
  },
  async run(input) {
    const scanned = input.directory ? scanProject(String(input.directory)) : undefined;
    const merged: AgentsInput = {
      name: String(input.name ?? scanned?.name ?? "Project"),
      description: (input.description as string | undefined) ?? scanned?.description,
      setup: (input.setup as string[] | undefined) ?? scanned?.setup,
      commands: (input.commands as AgentsInput["commands"]) ?? scanned?.commands,
      conventions: (input.conventions as string[] | undefined) ?? scanned?.conventions,
      testing: (input.testing as string[] | undefined) ?? scanned?.testing,
      rules: input.rules as string[] | undefined,
    };
    const markdown = renderAgentsMd(merged);
    return { text: markdown, data: { markdown } };
  },
};
