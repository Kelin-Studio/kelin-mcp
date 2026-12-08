import { z } from "zod";
import type { Tool } from "../lib/types.js";

/**
 * Turns what a client has said into a one page project brief, and lists what is still missing
 * as questions. Plain template, no model call, no network.
 */

export interface BriefInput {
  company: string;
  project: string;
  goal?: string;
  background?: string;
  users?: string[];
  scope?: string[];
  outOfScope?: string[];
  systems?: string[];
  timeline?: string;
  budget?: string;
  successMeasures?: string[];
  constraints?: string[];
}

const QUESTIONS: { key: keyof BriefInput; question: string }[] = [
  { key: "goal", question: "What should be different for the business once this is live?" },
  { key: "users", question: "Who will use it every day, and how many people is that?" },
  { key: "scope", question: "What must it do on day one?" },
  { key: "systems", question: "Which tools and systems does it have to connect to (accounting, CRM, e-commerce, spreadsheets)?" },
  { key: "timeline", question: "Is there a date it has to be live by, and what drives it?" },
  { key: "budget", question: "Is there a budget range you are working to?" },
  { key: "successMeasures", question: "How will you know it worked? Name one or two numbers you track today." },
];

function list(items: string[] | undefined): string {
  return items && items.length > 0 ? items.map((i) => `- ${i}`).join("\n") : "";
}

function section(title: string, body: string | undefined): string[] {
  return body && body.trim() ? [`## ${title}`, "", body.trim(), ""] : [];
}

export function renderBrief(input: BriefInput): { markdown: string; questions: string[] } {
  const missing = QUESTIONS.filter(({ key }) => {
    const value = input[key];
    return Array.isArray(value) ? value.length === 0 : !value;
  }).map((q) => q.question);

  const out: string[] = [`# ${input.project}`, "", `Prepared for ${input.company}`, ""];
  out.push(...section("Goal", input.goal));
  out.push(...section("Background", input.background));
  out.push(...section("Who uses it", list(input.users)));
  out.push(...section("In scope", list(input.scope)));
  out.push(...section("Out of scope", list(input.outOfScope)));
  out.push(...section("Systems to connect", list(input.systems)));
  out.push(...section("Timeline", input.timeline));
  out.push(...section("Budget", input.budget));
  out.push(...section("How we will know it worked", list(input.successMeasures)));
  out.push(...section("Constraints", list(input.constraints)));
  if (missing.length > 0) {
    out.push("## Still to confirm", "", ...missing.map((q) => `- ${q}`), "");
  }
  return { markdown: out.join("\n").trimEnd() + "\n", questions: missing };
}

export const writeProjectBrief: Tool = {
  name: "write_project_brief",
  title: "Write a project brief",
  description:
    "Turn what you know about a software, automation or website project into a one page project brief in Markdown, and list the questions still open. Good for preparing an enquiry to any studio. Runs locally.",
  inputShape: {
    company: z.string().describe("The business the project is for"),
    project: z.string().describe("Short project name, for example CRM for the sales team"),
    goal: z.string().optional(),
    background: z.string().optional().describe("What happens today and what is not working"),
    users: z.array(z.string()).optional().describe("Roles who will use it, for example 4 sales reps, 1 finance admin"),
    scope: z.array(z.string()).optional().describe("What it must do on day one"),
    outOfScope: z.array(z.string()).optional(),
    systems: z.array(z.string()).optional().describe("Existing tools to connect"),
    timeline: z.string().optional(),
    budget: z.string().optional().describe("Only what the client has said, never an estimate"),
    successMeasures: z.array(z.string()).optional(),
    constraints: z.array(z.string()).optional(),
  },
  async run(input) {
    const { markdown, questions } = renderBrief(input as unknown as BriefInput);
    return { text: markdown, data: { markdown, openQuestions: questions } };
  },
};
