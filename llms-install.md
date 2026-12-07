# Kelin Studio MCP: install for Cline and other agents

Kelin Studio is a remote MCP server. There is nothing to clone, build or install, and no API key.

Add this to the Cline MCP settings (`cline_mcp_settings.json`):

```json
{
  "mcpServers": {
    "kelin-studio": {
      "url": "https://www.kelin.studio/mcp",
      "type": "streamableHttp"
    }
  }
}
```

Tools: `get_services`, `search_case_studies`, `get_case_study`, `list_products`, `get_discovery_questions`, `book_call` (all read-only) and `submit_enquiry` (sends one message to the Kelin team, only with `confirm: true`).

Check it works: ask "What does Kelin Studio build, and which case studies involve an ERP?"
