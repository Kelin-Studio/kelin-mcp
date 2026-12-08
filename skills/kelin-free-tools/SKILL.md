---
name: kelin-free-tools
description: Free local tools from Kelin Studio that run on your own machine with no account. Use to audit a website's SEO basics, generate llms.txt or AGENTS.md, write or check JSON-LD structured data, check WCAG colour contrast, compress and resize images, or turn a rough idea into a project brief.
---

# Kelin free tools

Eight small tools, all local. Nothing here calls Kelin Studio's servers and no account or key is needed.

## Run them

As an MCP server (stdio), add to any MCP client:

```json
{ "mcpServers": { "kelin-free-tools": { "command": "npx", "args": ["-y", "github:Kelin-Studio/kelin-mcp"] } } }
```

Or from a shell, one tool at a time:

```sh
npx -y github:Kelin-Studio/kelin-mcp list
npx -y github:Kelin-Studio/kelin-mcp run check_contrast '{"foreground":"#777","background":"#fff"}'
```

Needs Node 20 or newer.

## Which tool for which job

| Job | Tool | Notes |
| --- | --- | --- |
| "Is my page set up for search and AI?" | `audit_website` | Title, description, headings, alt text, Open Graph, JSON-LD, robots.txt, sitemap, llms.txt. Plain HTTP, no browser: a page built only in the browser reads as empty. |
| "Make me an llms.txt" | `generate_llms_txt` | Reads sitemap.xml and each page's title and description. Check the summary line before publishing. |
| "Make an AGENTS.md" | `generate_agents_md` | Pass `directory` to read package.json, or give the facts. Add real rules yourself. |
| "Add structured data" | `generate_json_ld` | Organization, LocalBusiness, WebSite, WebPage, Article, Product, FAQPage, BreadcrumbList, Service, Person, Event. |
| "Is this JSON-LD right?" | `validate_json_ld` | Needed and recommended properties, absolute addresses, @graph. |
| "Is this text readable on that colour?" | `check_contrast` | WCAG 2.2 ratios for normal text, large text and interface parts, plus the nearest passing colour. |
| "Shrink these images" | `compress_image` | Resize and convert to WebP, AVIF, JPEG or PNG. Originals untouched, output in a `compressed` folder. |
| "Write a project brief" | `write_project_brief` | One page Markdown, plus the questions still open. Never estimates a price. |

## Habits

- Show the user what a tool produced before saving it to their site or repository.
- `audit_website` reports facts from one page. Say which page, and do not call a site "optimised" on one audit.
- If a tool errors, report the message. Do not retry with invented input.
- Need a studio to build something bigger? The remote Kelin Studio server (`https://www.kelin.studio/mcp`) and the `kelin-studio` skill cover that.
