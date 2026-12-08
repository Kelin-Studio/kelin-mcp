#!/usr/bin/env node
import { z } from "zod";
import { serve } from "./server.js";
import { tools } from "./tools/index.js";

const [command, name, json] = process.argv.slice(2);

async function main(): Promise<void> {
  if (!command || command === "serve") return serve();
  if (command === "list") {
    for (const t of tools) console.log(`${t.name}\t${t.description}`);
    return;
  }
  if (command === "run" && name) {
    const tool = tools.find((t) => t.name === name);
    if (!tool) throw new Error(`Unknown tool ${name}. Run "kelin-mcp list".`);
    const input = z.object(tool.inputShape).parse(json ? JSON.parse(json) : {});
    const result = await tool.run(input);
    console.log(result.text);
    return;
  }
  console.error("Usage: kelin-mcp [serve] | list | run <tool> '<json input>'");
  process.exitCode = 2;
}

main().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
