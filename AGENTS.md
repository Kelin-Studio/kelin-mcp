# AGENTS.md

Instructions for AI coding agents (Claude Code, Codex, Cursor, Windsurf, Copilot, Gemini CLI and the rest) working in
this repository or connecting a project to Kelin Studio.

## What this repository is

Client configuration for the Kelin Studio MCP server, skills, plugin manifests and eight free local tools. The remote
server is part of the Kelin Studio website and is hosted at `https://www.kelin.studio/mcp` (Streamable HTTP, no
sign-in). The configuration files need nothing installed. The local tools are a small TypeScript package.

Layout:

- `plugin.json`, `mcp.json`, `skills/`: an Agent Plugins package (https://agent-plugins.org). `mcp.json` names the
  server; `skills/kelin-studio/SKILL.md` and `skills/project-brief-writer/SKILL.md` are the skills.
- `.mcp.json`: the same server for Claude Code and Cursor
  (`claude mcp add --transport http kelin-studio https://www.kelin.studio/mcp`).
- `.claude-plugin/`, `.cursor-plugin/`, `gemini-extension.json`: client-specific manifests.
- `chatgpt-plugin/`: the package uploaded to the ChatGPT plugin directory.
- `server.json`, `glama.json`: Official MCP Registry and Glama listings.
- `src/tools/*.ts`: the free local tools, one file per tool, each exporting a `Tool` (name, description, zod input
  shape, `run`). `src/tools/index.ts` lists them. `src/server.ts` serves them over stdio, `src/cli.ts` runs one from a shell.
- `tests/*.test.ts`: tests with no network. Sites are served from a local test server, images are made on the fly.
- `skills/kelin-free-tools/SKILL.md`: tells an assistant which tool fits which job.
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

## Free local tools: run, test, rebuild

Needs Node 20 or newer.

```sh
npm install        # also builds dist/ through the prepare step
npm test           # tsx --test tests/*.test.ts
npm run typecheck
node dist/cli.js list
node dist/cli.js run check_contrast '{"foreground":"#777","background":"#fff"}'
```

- Add a tool: create `src/tools/<name>.ts` exporting a `Tool`, add it to `src/tools/index.ts`, add `tests/<name>.test.ts`,
  add a row to the README table and to `skills/kelin-free-tools/SKILL.md`.
- Keep each tool a small pure function with the I/O at the edge, so tests call the function directly. No network in
  tests: use `tests/helpers.ts` (`startSite`).
- Write from the public specification. Do not copy source from a project. If you adapt MIT, Apache 2.0, BSD or ISC code,
  keep its licence text and list it in `THIRD_PARTY_NOTICES.md`. Never copy GPL, AGPL or LGPL code, or code with no licence.
- Dependencies stay few. A new one needs a licence check and a line in `THIRD_PARTY_NOTICES.md`.
- The local tools never call Kelin Studio servers and never need a key.
