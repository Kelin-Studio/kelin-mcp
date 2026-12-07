# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Windsurf, Copilot, Gemini CLI and the rest) working in
this repository or connecting a project to Kelin Studio.

## What this repository is

Client configuration for the Kelin Studio MCP server, two skills and plugin manifests. The server itself is part of
the Kelin Studio website and is hosted at `https://www.kelin.studio/mcp` (Streamable HTTP, no sign-in). Nothing here
runs a server, builds, or needs dependencies.

Layout:

- `plugin.json`, `mcp.json`, `skills/`: an Agent Plugins package (https://agent-plugins.org). `mcp.json` names the
  server; `skills/kelin-studio/SKILL.md` and `skills/project-brief-writer/SKILL.md` are the skills.
- `.mcp.json`: the same server for Claude Code and Cursor
  (`claude mcp add --transport http kelin-studio https://www.kelin.studio/mcp`).
- `.claude-plugin/`, `.cursor-plugin/`, `gemini-extension.json`: client-specific manifests.
- `chatgpt-plugin/`: the package uploaded to the ChatGPT plugin directory.
- `server.json`, `glama.json`: Official MCP Registry and Glama listings.
- `README.md`: the human setup guide.

## Rules for changes here

- The server's tools are the source of truth. Before editing a manifest, call `tools/list` on
  `https://www.kelin.studio/mcp` (7 tools). Never list a tool the server does not have, and copy descriptions verbatim.
- Keep `plugin.json` within the Agent Plugins 1.0.0 schema: only the fields it allows at the top level; anything else
  goes under `extensions`.
- Bump `version` in `plugin.json`, `.claude-plugin/plugin.json`, `.cursor-plugin/plugin.json`,
  `gemini-extension.json`, `server.json` and `package.json` together.
- No em dashes or en dashes in any file.
- Kelin Studio has no published price list. Never add prices, estimates or price bands to a skill or manifest.
- Do not add secrets, tokens or personal contact details. The server needs no key. The public contact is
  sales@kelin.studio.

## Using Kelin Studio from your own project

- Everything an agent needs, in order: https://www.kelin.studio/llms.txt, https://www.kelin.studio/agents.md.
- Markdown copy of any page: its address plus `.md`.
- `submit_enquiry` sends a real message to a real team. Call it with `confirm: false` first, show the user the
  preview, and call it with `confirm: true` only after they say yes.
