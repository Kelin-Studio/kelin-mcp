import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { tools } from "./tools/index.js";

/** Local MCP server over stdio. It never calls Kelin Studio: everything runs on this machine. */
export async function serve(): Promise<void> {
  const server = new McpServer({ name: "kelin-free-tools", version: "1.1.0" });
  for (const tool of tools) {
    server.registerTool(tool.name, { title: tool.title, description: tool.description, inputSchema: tool.inputShape }, async (args) => {
      try {
        const result = await tool.run(args as Record<string, unknown>);
        return { content: [{ type: "text" as const, text: result.text }] };
      } catch (error) {
        return { isError: true, content: [{ type: "text" as const, text: (error as Error).message }] };
      }
    });
  }
  await server.connect(new StdioServerTransport());
}
