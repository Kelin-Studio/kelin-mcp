import type { Tool } from "../lib/types.js";
import { auditWebsite } from "./audit-website.js";
import { checkContrast } from "./check-contrast.js";
import { compressImageTool } from "./compress-image.js";
import { generateAgentsMd } from "./generate-agents-md.js";
import { generateJsonLdTool, validateJsonLdTool } from "./json-ld.js";
import { generateLlmsTxt } from "./generate-llms-txt.js";
import { writeProjectBrief } from "./write-project-brief.js";

/** Every free tool. Add a new one here and it appears in the MCP server and the CLI. */
export const tools: Tool[] = [
  auditWebsite,
  generateLlmsTxt,
  generateAgentsMd,
  generateJsonLdTool,
  validateJsonLdTool,
  checkContrast,
  compressImageTool,
  writeProjectBrief,
];
