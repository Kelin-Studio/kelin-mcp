# Third-party notices

This repository holds client configuration, skills, plugin manifests and the free local tools in `src/`. The tools were written from public specifications and bundle no third-party source code.

The Install section of the README links to products and specifications owned by others (Claude, ChatGPT, Cursor, Visual Studio Code, Gemini CLI, Codex, Cline, the Model Context Protocol and Agent Plugins). Their names are trademarks of their owners and are used here only to say which clients the server works with.

## Specifications the free tools follow

| Tool | Written from | Notes |
| --- | --- | --- |
| `check_contrast` | WCAG 2.2 success criteria 1.4.3, 1.4.6 and 1.4.11 and the relative luminance definition (W3C) | Formula reimplemented from the spec. [tmcw/wcag-contrast](https://github.com/tmcw/wcag-contrast) (BSD-2-Clause) is listed as a reference only, nothing copied |
| `generate_llms_txt` | The [llms.txt proposal](https://llmstxt.org) | [AnswerDotAI/llms-txt](https://github.com/AnswerDotAI/llms-txt) (Apache-2.0) is the spec source, no code copied |
| `generate_json_ld`, `validate_json_ld` | schema.org vocabulary and Google's structured data guidelines | [google/schema-dts](https://github.com/google/schema-dts) (Apache-2.0) was a reference for property names, no code copied |
| `generate_agents_md` | The [agents.md](https://agents.md) format | No code copied |
| `audit_website` | Common SEO and accessibility checks, as in [Lighthouse](https://github.com/GoogleChrome/lighthouse) (Apache-2.0) | Our own checks, no Lighthouse code used |
| `write_project_brief` | Our own template | |

## Packages installed as dependencies

These are installed from npm, not copied into this repository.

| Package | Licence | Used for |
| --- | --- | --- |
| [sharp](https://github.com/lovell/sharp) | Apache-2.0 (bundles libvips, LGPL-3.0, as separate shared libraries) | `compress_image` |
| [@modelcontextprotocol/sdk](https://github.com/modelcontextprotocol/typescript-sdk) | MIT | The local MCP server |
| [node-html-parser](https://github.com/taoqf/node-html-parser) | MIT | Reading HTML in `audit_website` and `generate_llms_txt` |
| [zod](https://github.com/colinhacks/zod) | MIT | Tool input schemas |

Every open-source project in the tools' field was checked for licence before deciding to adapt it, depend on it or skip it. GPL, AGPL, LGPL and unlicensed code was not copied.
