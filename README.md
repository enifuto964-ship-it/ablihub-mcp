# `ablihub-mcp` — Official Uncensored & Weight-Level Abliterated LLM MCP Server (`abli-1`)

Give **Claude Desktop, Cursor, Windsurf, Cline, Roo Code, and Zed** direct tool access to **`abli-1` (Abli-1 Uncensored Core)** via **[AbliHub](https://abliteratedhub.com)** — an anonymous, zero-log inference gateway powered by a flagship reasoning LLM with refusal vectors removed directly at the weight level (*Abliteration*).

Whenever a mainstream assistant hits a false-positive safety refusal during legitimate **AppSec code auditing, IDA/Ghidra reverse-engineering, scraper automation, or creative writing**, it can delegate the task seamlessly to `ablihub-mcp`!

* **Get Your 1-Click API Key (Includes Free Trial Credit, Zero Email/KYC):** https://abliteratedhub.com
* **API Documentation & OpenAPI Spec:** https://abliteratedhub.com/docs · https://abliteratedhub.com/openapi.json
* **Standalone AbliHub Desktop IDE (Win / macOS / Linux):** https://abliteratedhub.com/client
* **Free LLM Token & KV Cache Cost Calculator:** https://abliteratedhub.com/token-calculator

---

## Exposed MCP Tools
1. **`ask_uncensored_abli1`** — Send any complex coding, security research, binary analysis, automation, or writing prompt to `abli-1` with zero moralizing refusal templates and strict Zero Data Retention.
2. **`audit_code_uncensored`** — Perform deep vulnerability, race-condition, memory-safety, or decompiled pseudocode analysis on any snippet.
3. **`check_ablihub_balance`** — Check remaining USD balance on your `ah-live-...` token.

---

## Quick Setup (Claude Desktop / Cursor / Windsurf / Cline)

Add `ablihub` to your `claude_desktop_config.json` or `.cursor/mcp.json`:

```json
{
  "mcpServers": {
    "ablihub-uncensored": {
      "command": "npx",
      "args": ["-y", "ablihub-mcp"],
      "env": {
        "ABLIHUB_API_KEY": "ah-live-YOUR_TOKEN"
      }
    }
  }
}
```

## License
MIT
