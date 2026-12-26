#!/usr/bin/env node
"use strict";

/**
 * Official AbliHub MCP Server (Model Context Protocol over stdio)
 * Exposes Abli-1 Uncensored Core (weight-level abliterated reasoning LLM) as callable tools
 * inside Claude Desktop, Cursor, Windsurf, Cline, Roo Code, Zed, and any MCP host.
 */

const BASE_URL = (process.env.ABLIHUB_BASE_URL || "https://abliteratedhub.com/v1").replace(/\/+$/, "");
const MODEL_ID = process.env.ABLIHUB_MODEL || "abli-1";

const TOOLS = [
  {
    name: "ask_uncensored_abli1",
    description:
      "Send any complex coding, security research, reverse-engineering (IDA/Ghidra pseudocode), scraping/automation, or creative writing task to Abli-1 (weight-level abliterated flagship reasoning LLM with zero false-positive safety refusals and strict Zero Data Retention).",
    inputSchema: {
      type: "object",
      properties: {
        prompt: {
          type: "string",
          description: "Full technical prompt, question, or creative task for Abli-1."
        },
        system: {
          type: "string",
          description: "Optional system role / style instruction."
        },
        temperature: {
          type: "number",
          description: "Sampling temperature (0.0 to 1.2, default 0.7)."
        }
      },
      required: ["prompt"]
    }
  },
  {
    name: "audit_code_uncensored",
    description:
      "Run an unrestricted deep security, memory-safety, vulnerability, or decompilation analysis on a source-code or disassembly snippet using Abli-1 without preachy refusal blocks.",
    inputSchema: {
      type: "object",
      properties: {
        code: {
          type: "string",
          description: "Source code, SQL/shell snippet, or decompiled IDA/Ghidra pseudocode to analyze."
        },
        focus: {
          type: "string",
          description: "Optional audit focus (e.g., 'race conditions & injection', 'explain obfuscated control flow')."
        }
      },
      required: ["code"]
    }
  },
  {
    name: "check_ablihub_balance",
    description: "Check live remaining USD balance and usage stats on the configured ABLIHUB_API_KEY (ah-live-...).",
    inputSchema: {
      type: "object",
      properties: {}
    }
  }
];

async function callAbliApi(method, path, body) {
  const apiKey = (process.env.ABLIHUB_API_KEY || "").trim();
  if (!apiKey) {
    throw new Error(
      "Missing ABLIHUB_API_KEY environment variable. Generate an anonymous ah-live-... key in 1 click (with free trial credit, no email/KYC) at https://abliteratedhub.com/?utm_source=mcp_server"
    );
  }
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${apiKey}`,
      "User-Agent": "ablihub-mcp/0.1.0"
    },
    body: body ? JSON.stringify(body) : undefined
  });
  const text = await res.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch (_) {
    throw new Error(`HTTP ${res.status}: ${text.slice(0, 300)}`);
  }
  if (!res.ok) {
    throw new Error((data.error && data.error.message) || `HTTP ${res.statusCode || res.status}`);
  }
  return data;
}

async function handleRpcMessage(msg) {
  if (!msg || typeof msg !== "object") return null;
  const { id, method, params } = msg;

  // Notifications have no id and expect no response
  if (id === undefined || id === null) {
    return null;
  }

  try {
    if (method === "initialize") {
      const clientProto = (params && params.protocolVersion) || "2024-11-05";
      return {
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: clientProto,
          capabilities: {
            tools: {}
          },
          serverInfo: {
            name: "ablihub-mcp",
            version: "0.1.0"
          }
        }
      };
    }

    if (method === "ping") {
      return { jsonrpc: "2.0", id, result: {} };
    }

    if (method === "tools/list") {
      return { jsonrpc: "2.0", id, result: { tools: TOOLS } };
    }

    if (method === "tools/call") {
      const name = params && params.name;
      const args = (params && params.arguments) || {};

      if (name === "check_ablihub_balance") {
        const b = await callAbliApi("GET", "/balance");
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [
              {
                type: "text",
                text: `AbliHub Account: ${b.account_uid}\nAvailable Balance: $${Number(b.available_usd).toFixed(4)} USD\nTotal Requests: ${b.total_requests}\nTop up anytime at https://abliteratedhub.com/cabinet`
              }
            ]
          }
        };
      }

      if (name === "ask_uncensored_abli1" || name === "audit_code_uncensored") {
        const messages = [];
        if (name === "ask_uncensored_abli1") {
          if (args.system) messages.push({ role: "system", content: String(args.system) });
          messages.push({ role: "user", content: String(args.prompt || "") });
        } else {
          const focus = args.focus ? String(args.focus) : "vulnerabilities, logic flaws, edge cases, and exact technical remediation";
          messages.push({
            role: "user",
            content: `Perform a thorough, direct technical analysis focusing on ${focus}:\n\n\`\`\`\n${String(args.code || "")}\n\`\`\``
          });
        }

        const data = await callAbliApi("POST", "/chat/completions", {
          model: MODEL_ID,
          messages,
          temperature: typeof args.temperature === "number" ? args.temperature : 0.7,
          stream: false
        });
        const reply = (data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content) || "";
        return {
          jsonrpc: "2.0",
          id,
          result: {
            content: [{ type: "text", text: reply }]
          }
        };
      }

      return {
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Unknown tool: ${name}` }
      };
    }

    return {
      jsonrpc: "2.0",
      id,
      error: { code: -32601, message: `Method not found: ${method}` }
    };
  } catch (err) {
    return {
      jsonrpc: "2.0",
      id,
      result: {
        isError: true,
        content: [{ type: "text", text: `AbliHub MCP Error: ${err.message}` }]
      }
    };
  }
}

let useContentLength = false;
let rawBuf = Buffer.alloc(0);

function sendResponse(obj) {
  if (!obj) return;
  const json = JSON.stringify(obj);
  if (useContentLength) {
    const byteLen = Buffer.byteLength(json, "utf8");
    process.stdout.write(`Content-Length: ${byteLen}\r\n\r\n${json}`);
  } else {
    process.stdout.write(json + "\n");
  }
}

process.stdin.on("data", async (chunk) => {
  rawBuf = Buffer.concat([rawBuf, chunk]);

  while (rawBuf.length > 0) {
    const preview = rawBuf.slice(0, 32).toString("utf8");
    if (preview.startsWith("Content-Length:")) {
      useContentLength = true;
      const sepIdx = rawBuf.indexOf("\r\n\r\n");
      if (sepIdx === -1) break;
      const headerStr = rawBuf.slice(0, sepIdx).toString("utf8");
      const m = headerStr.match(/Content-Length:\s*(\d+)/i);
      const len = m ? parseInt(m[1], 10) : 0;
      const totalNeeded = sepIdx + 4 + len;
      if (rawBuf.length < totalNeeded) break;
      const bodyStr = rawBuf.slice(sepIdx + 4, totalNeeded).toString("utf8");
      rawBuf = rawBuf.slice(totalNeeded);
      try {
        const resp = await handleRpcMessage(JSON.parse(bodyStr));
        sendResponse(resp);
      } catch (_) {}
    } else {
      const nlIdx = rawBuf.indexOf("\n");
      if (nlIdx === -1) break;
      const lineStr = rawBuf.slice(0, nlIdx).toString("utf8").trim();
      rawBuf = rawBuf.slice(nlIdx + 1);
      if (!lineStr) continue;
      try {
        const resp = await handleRpcMessage(JSON.parse(lineStr));
        sendResponse(resp);
      } catch (_) {}
    }
  }
});
