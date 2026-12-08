<p align="center">
  <img src="assets/logo.png" width="96" alt="Kelin Studio logo">
</p>

# Kelin Studio, as a plugin for your AI app

Find out what [Kelin Studio](https://www.kelin.studio) can do for a business, from inside Claude, ChatGPT, Cursor or any MCP client. Kelin Studio is a Singapore studio that connects scattered operations into one system: CRM, ERP, workflow automation, integrations, dashboards, AI assistants and websites, for businesses in Singapore and Southeast Asia. Ask your assistant who builds CRM and ERP in Singapore, and it can check fit, find real case studies, help you write a project brief and hand you the booking link.

No account, no API key, nothing to install or run.

[![Add to Cursor](https://img.shields.io/badge/Cursor-Add%20to%20Cursor-000000?logo=cursor&logoColor=white)](https://cursor.com/install-mcp?name=kelin-studio&config=eyJ1cmwiOiJodHRwczovL3d3dy5rZWxpbi5zdHVkaW8vbWNwIn0%3D)
[![Install in VS Code](https://img.shields.io/badge/VS%20Code-Install%20server-0098FF?logo=visualstudiocode&logoColor=white)](https://insiders.vscode.dev/redirect/mcp/install?name=kelin-studio&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A//www.kelin.studio/mcp%22%7D)
[![Claude Code](https://img.shields.io/badge/Claude%20Code-plugin-D97757?logo=anthropic&logoColor=white)](#claude-code)
[![Gemini CLI](https://img.shields.io/badge/Gemini%20CLI-extension-4285F4?logo=googlegemini&logoColor=white)](#gemini-cli)

[![MCP Registry](https://img.shields.io/badge/MCP%20Registry-studio.kelin%2Fmcp-2f6feb)](https://registry.modelcontextprotocol.io/v0/servers?search=studio.kelin/mcp)
[![Glama](https://glama.ai/mcp/connectors/studio.kelin/mcp/badges/score.svg)](https://glama.ai/mcp/connectors/studio.kelin/mcp)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
[![Release](https://img.shields.io/github/v/release/Kelin-Studio/kelin-mcp)](https://github.com/Kelin-Studio/kelin-mcp/releases)
[![Stars](https://img.shields.io/github/stars/Kelin-Studio/kelin-mcp?style=flat)](https://github.com/Kelin-Studio/kelin-mcp/stargazers)

## Install

The server lives at one address and needs no sign-in:

```
https://www.kelin.studio/mcp
```

| Client | Install |
| --- | --- |
| Claude | Settings, Connectors, **Add custom connector**, paste the address. |
| ChatGPT | Settings, Apps, Advanced, turn on **Developer mode**, create an app with the address and **No authentication**. |
| Claude Code | Install the plugin with the [commands below](#claude-code), or `claude mcp add --transport http kelin-studio https://www.kelin.studio/mcp`. |
| Codex | `codex mcp add kelin-studio --url https://www.kelin.studio/mcp` |
| Gemini CLI | Install this repository as an extension with the [command below](#gemini-cli). |
| Cursor | [Add to Cursor](https://cursor.com/install-mcp?name=kelin-studio&config=eyJ1cmwiOiJodHRwczovL3d3dy5rZWxpbi5zdHVkaW8vbWNwIn0%3D), or use `.mcp.json` from this repo. |
| VS Code and GitHub Copilot | [Install in VS Code](https://insiders.vscode.dev/redirect/mcp/install?name=kelin-studio&config=%7B%22type%22%3A%22http%22%2C%22url%22%3A%22https%3A//www.kelin.studio/mcp%22%7D), or add `{"servers":{"kelin-studio":{"type":"http","url":"https://www.kelin.studio/mcp"}}}` to `.vscode/mcp.json`. |
| Cline and other MCP clients | Follow [llms-install.md](llms-install.md). Any client that speaks Streamable HTTP works. |
| Any Agent Plugins client | This repository is an [Agent Plugins](https://agent-plugins.org) package: `plugin.json`, `mcp.json` and `skills/`. |

### Claude Code

Run these in a Claude Code session:

```text
/plugin marketplace add Kelin-Studio/kelin-mcp#release
/plugin install kelin-studio@kelin-studio
```

### Gemini CLI

Run this in your terminal, then restart the Gemini CLI session:

```sh
gemini extensions install https://github.com/Kelin-Studio/kelin-mcp --ref release
```

### Skills only

```sh
npx skills add Kelin-Studio/kelin-mcp
```

This adds `kelin-studio` (when and how to use the server) and `project-brief-writer` (turns a rough idea into a brief Kelin can scope).

## Try it

- "Who can build a CRM and an ERP that talk to each other for a Singapore retailer?"
- "Show me Kelin Studio case studies about AI customer support."
- "Help me write a project brief for Kelin Studio. We run three clinics and our bookings are in a spreadsheet."
- "What would Kelin ask me before scoping a workflow automation project?"
- "Book a call with Kelin Studio."

## Free tools (run locally, no account)

The same repository holds eight small tools that run on your machine. They never call Kelin Studio, and they need no account or key. Use them from any MCP client, or from a shell.

```json
{ "mcpServers": { "kelin-free-tools": { "command": "npx", "args": ["-y", "github:Kelin-Studio/kelin-mcp"] } } }
```

| Tool | What it does |
| --- | --- |
| `audit_website` | Checks a page for what search engines and AI assistants read first: title, description, headings, alt text, Open Graph, JSON-LD, robots.txt, sitemap and llms.txt |
| `generate_llms_txt` | Builds an [llms.txt](https://llmstxt.org) from a live site's sitemap |
| `generate_agents_md` | Writes an [AGENTS.md](https://agents.md) for a repository, reading package.json if you point it at a folder |
| `generate_json_ld` | Builds schema.org JSON-LD for 11 common types |
| `validate_json_ld` | Checks JSON-LD for the properties Google needs for rich results |
| `check_contrast` | WCAG 2.2 contrast ratio, with the nearest text colour that passes |
| `compress_image` | Resizes and recompresses images to WebP, AVIF, JPEG or PNG and reports the saving |
| `write_project_brief` | Turns a rough idea into a one page project brief and lists the questions still open |

From a shell, with Node 20 or newer:

```sh
npx -y github:Kelin-Studio/kelin-mcp list
npx -y github:Kelin-Studio/kelin-mcp run check_contrast '{"foreground":"#777","background":"#fff"}'
```

Each tool is one small file in `src/tools/` with tests in `tests/`, written from the public specifications (WCAG 2.2, llmstxt.org, schema.org, agents.md). [AGENTS.md](AGENTS.md) explains how to run, test and rebuild them. Sharp does the image work and is the only heavy dependency. Source projects and licences are listed in [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). The `kelin-free-tools` skill tells an assistant which tool to reach for.

## Tools (remote server)

| Tool | Writes | What it does |
| --- | --- | --- |
| `get_services` | no | What Kelin builds, good and poor fits, how projects run, how to reach the team |
| `search_case_studies` | no | Search published client case studies by industry, system or technology |
| `get_case_study` | no | One case study in full: challenge, solution, result and figures |
| `list_products` | no | The products Kelin builds itself, with links |
| `get_discovery_questions` | no | The questions Kelin needs answered to scope a project |
| `book_call` | no | The booking link, email and WhatsApp. Books nothing itself |
| `submit_enquiry` | one message | Sends an enquiry to the Kelin team. Needs `confirm: true`, which the assistant sets only after you approved the text |

There is no price tool. Kelin has no published price list and scopes each project after a first call, so the server never quotes or estimates a price. Nothing here spends money, books a slot or buys anything.

## Kelin Studio products

Kelin Studio also builds and runs its own products. `list_products` returns each with its link.

| Product | What it is | MCP server |
| --- | --- | --- |
| [GrooveSheet](https://www.groovesheet.net/) | Sheet music, MIDI and stems for any song | [groovesheet-mcp](https://github.com/groovesheet/groovesheet-mcp) |
| [ChatFairy](https://chatfairy.chat/) | AI chatbots for WhatsApp and Telegram | [chatfairy-mcp](https://github.com/Kelin-Studio/chatfairy-mcp) |
| [RedTik](https://redtik.io/) | Ticketing marketplace for live events in Asia | coming soon |
| [Makan Box](https://www.makanbox.com/) | Custom printed food packaging | [makanbox-mcp](https://github.com/Kelin-Studio/makanbox-mcp) |
| [Volumet](https://www.volumet.net/) | 3D laser scanning in Singapore | [volumet-mcp](https://github.com/Kelin-Studio/volumet-mcp) |
| [Onehub](https://onehub.world/) | One operations platform for service providers | at onehub.world |

## Privacy and access

The read tools return public information from kelin.studio and store nothing about you. `submit_enquiry` sends the name, email and message you approved to the Kelin Studio team, goes through the same bot protection as the website contact form and is rate limited. The server asks for no sign-in and holds no account data. See the [privacy policy](https://www.kelin.studio/privacy).

## Listings

- [Official MCP Registry](https://registry.modelcontextprotocol.io/v0/servers?search=studio.kelin/mcp): `studio.kelin/mcp`
- [Glama](https://glama.ai/mcp/connectors/studio.kelin/mcp): scored and tested through the MCP Inspector
- [Developers page](https://www.kelin.studio/developers)

## Versions and development

`main` holds development source. The `release` branch and [GitHub Releases](https://github.com/Kelin-Studio/kelin-mcp/releases) hold tagged packages, which is what the Claude Code and Gemini CLI commands above install. The remote server is part of the Kelin Studio website and is deployed with it. This repository holds the client configuration, skills, plugin manifests and the free local tools (`src/`, `tests/`). Run the tests before opening a pull request. Bump `version` in `plugin.json`, `.claude-plugin/plugin.json`, `.claude-plugin/marketplace.json`, `.cursor-plugin/plugin.json`, `gemini-extension.json`, `server.json` and `package.json` together. See [AGENTS.md](AGENTS.md).

## Support and links

- Developers page: https://www.kelin.studio/developers
- Server card: https://www.kelin.studio/mcp/server-card
- For coding agents: [AGENTS.md](AGENTS.md), [llms-install.md](llms-install.md), https://www.kelin.studio/llms.txt, https://www.kelin.studio/agents.md
- Official MCP Registry name: `studio.kelin/mcp`
- Email: sales@kelin.studio
- Third-party notices: [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)

Maintained by Kelin Studio Pte. Ltd. The files in this repository are licensed under [MIT](LICENSE). The licence does not cover the Kelin Studio website, its content or its trademarks.
