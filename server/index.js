#!/usr/bin/env node
"use strict";

const { execFile } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const readline = require("node:readline");

const SERVER_INFO = {
  name: "powersync-cli-mcp",
  version: "1.1.0",
};

const PROTOCOL_VERSION = "2024-11-05";

function cleanEnvVar(name) {
  const val = process.env[name];
  if (!val || /^\$\{[A-Z0-9_]+\}$/.test(val.trim()) || /^(local|none)$/i.test(val.trim())) {
    return undefined;
  }
  return val.trim();
}

function buildCliEnv() {
  const env = { ...process.env };
  const token = cleanEnvVar("PS_ADMIN_TOKEN");
  const apiUrl = cleanEnvVar("API_URL");
  const instanceId = cleanEnvVar("INSTANCE_ID");

  if (token) env.PS_ADMIN_TOKEN = token;
  else delete env.PS_ADMIN_TOKEN;

  if (apiUrl) env.API_URL = apiUrl;
  else delete env.API_URL;

  if (instanceId) env.INSTANCE_ID = instanceId;
  else delete env.INSTANCE_ID;

  return env;
}

function runPowerSyncCli(args, cwd) {
  const env = buildCliEnv();
  const isWin = process.platform === "win32";
  const options = {
    cwd: cwd || process.cwd(),
    env,
    timeout: 60000,
    maxBuffer: 1024 * 1024 * 4,
    shell: isWin,
  };

  return new Promise((resolve) => {
    execFile("powersync", args, options, (err, stdout, stderr) => {
      const missingBin = err && (err.code === "ENOENT" || /not recognized|not found|ENOENT/i.test(stderr || ""));
      if (missingBin) {
        execFile("npx", ["--yes", "powersync", ...args], options, (npxErr, npxOut, npxErrOut) => {
          resolve({
            ok: !npxErr,
            code: npxErr ? npxErr.code ?? 1 : 0,
            stdout: npxOut || "",
            stderr: npxErrOut || (npxErr ? npxErr.message : ""),
          });
        });
        return;
      }
      resolve({
        ok: !err,
        code: err ? err.code ?? 1 : 0,
        stdout: stdout || "",
        stderr: stderr || (err ? err.message : ""),
      });
    });
  });
}

function formatResult(res, extraNote) {
  const parts = [];
  if (res.stdout.trim()) parts.push(res.stdout.trim());
  if (res.stderr.trim()) parts.push(`stderr:\n${res.stderr.trim()}`);
  if (extraNote) parts.push(extraNote);
  const text = parts.join("\n\n") || (res.ok ? "Command succeeded with no output." : `Command failed (exit code ${res.code}).`);
  return {
    content: [{ type: "text", text }],
    isError: !res.ok,
  };
}

function getConfigPath() {
  return path.join(os.homedir(), ".config", "powersync", "config.yaml");
}

const TOOLS = [
  {
    name: "powersync_auth_status",
    description:
      "Check PowerSync CLI authentication status by querying instances and checking PS_ADMIN_TOKEN / local config.yaml.",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: {
          type: "string",
          description: "Optional project directory.",
        },
      },
    },
  },
  {
    name: "powersync_save_token",
    description:
      "Save a PowerSync Personal Access Token to ~/.config/powersync/config.yaml so the PowerSync CLI and MCP tools can authenticate.",
    inputSchema: {
      type: "object",
      required: ["token"],
      properties: {
        token: {
          type: "string",
          description: "PowerSync Personal Access Token from https://dashboard.powersync.com.",
        },
      },
    },
  },
  {
    name: "powersync_logout",
    description: "Remove the stored PowerSync auth token (~/.config/powersync/config.yaml).",
    inputSchema: {
      type: "object",
      properties: {},
    },
  },
  {
    name: "powersync_fetch_instances",
    description: "List PowerSync Cloud and linked instances.",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: {
          type: "string",
          description: "Optional project directory.",
        },
      },
    },
  },
  {
    name: "powersync_status",
    description: "Show status and diagnostics of the linked PowerSync instance.",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: {
          type: "string",
          description: "Project directory containing PowerSync config.",
        },
      },
    },
  },
  {
    name: "powersync_link",
    description: "Link a project directory to a PowerSync Cloud or self-hosted instance.",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: {
          type: "string",
          description: "Project directory to link.",
        },
        mode: {
          type: "string",
          enum: ["cloud", "self-hosted"],
          description: "Target mode (cloud or self-hosted). Defaults to cloud.",
        },
        instanceId: {
          type: "string",
          description: "Optional PowerSync Cloud instance ID.",
        },
        apiUrl: {
          type: "string",
          description: "Optional self-hosted PowerSync API URL.",
        },
      },
    },
  },
  {
    name: "powersync_deploy_sync_config",
    description: "Validate or deploy PowerSync sync configuration (sync-config.yaml).",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: {
          type: "string",
          description: "Project directory containing sync configuration.",
        },
        dryRun: {
          type: "boolean",
          description: "If true, previews changes with --dry-run without deploying.",
        },
      },
    },
  },
  {
    name: "powersync_generate_schema",
    description: "Generate typed client schema code from the linked PowerSync instance.",
    inputSchema: {
      type: "object",
      properties: {
        projectDir: {
          type: "string",
          description: "Project directory.",
        },
        language: {
          type: "string",
          description: "Target language (e.g., typescript, dart, kotlin, swift, rust).",
        },
        outputPath: {
          type: "string",
          description: "Optional output file path.",
        },
      },
    },
  },
  {
    name: "powersync_local_docker",
    description: "Control a local PowerSync Docker instance (configure, start, stop, or reset).",
    inputSchema: {
      type: "object",
      required: ["action"],
      properties: {
        action: {
          type: "string",
          enum: ["configure", "start", "stop", "reset"],
          description: "Docker action to run.",
        },
        projectDir: {
          type: "string",
          description: "Project directory.",
        },
      },
    },
  },
];

async function handleToolCall(name, args = {}) {
  const cwd = args.projectDir || process.cwd();

  switch (name) {
    case "powersync_auth_status": {
      const token = cleanEnvVar("PS_ADMIN_TOKEN");
      const apiUrl = cleanEnvVar("API_URL");
      const hasConfigFile = fs.existsSync(getConfigPath());
      const configSummary = [
        `Target: ${apiUrl ? `Self-hosted / Local (${apiUrl})` : "PowerSync Cloud (default)"}`,
        `PS_ADMIN_TOKEN: ${token ? "set in environment" : "not set"}`,
        `Saved CLI config (~/.config/powersync/config.yaml): ${hasConfigFile ? "present" : "not found"}`,
      ].join("\n");

      const res = await runPowerSyncCli(["fetch", "instances"], cwd);
      const authHint = !res.ok
        ? "Not authenticated. Ask the user for a Personal Access Token from https://dashboard.powersync.com (and save it with `powersync_save_token`), or have them run `npx powersync login` in their terminal."
        : undefined;
      return formatResult(res, `${configSummary}${authHint ? `\n\n${authHint}` : ""}`);
    }

    case "powersync_save_token": {
      const raw = (args.token || "").trim();
      if (!raw || /[\r\n]/.test(raw)) {
        return {
          content: [{ type: "text", text: "Invalid token provided." }],
          isError: true,
        };
      }
      const cfgPath = getConfigPath();
      fs.mkdirSync(path.dirname(cfgPath), { recursive: true });
      fs.writeFileSync(cfgPath, `auth:\n  token: ${raw}\n`, { encoding: "utf8", mode: 0o600 });
      return {
        content: [{ type: "text", text: `PowerSync token saved to ${cfgPath}.` }],
      };
    }

    case "powersync_logout": {
      const res = await runPowerSyncCli(["logout"], cwd);
      return formatResult(res);
    }

    case "powersync_fetch_instances": {
      const res = await runPowerSyncCli(["fetch", "instances"], cwd);
      return formatResult(res);
    }

    case "powersync_status": {
      const res = await runPowerSyncCli(["status"], cwd);
      return formatResult(res);
    }

    case "powersync_link": {
      const mode = args.mode === "self-hosted" ? "self-hosted" : "cloud";
      const cliArgs = ["link", mode];
      if (mode === "cloud" && (args.instanceId || cleanEnvVar("INSTANCE_ID"))) {
        cliArgs.push("--instance-id", args.instanceId || cleanEnvVar("INSTANCE_ID"));
      } else if (mode === "self-hosted" && (args.apiUrl || cleanEnvVar("API_URL"))) {
        cliArgs.push("--api-url", args.apiUrl || cleanEnvVar("API_URL"));
      }
      const res = await runPowerSyncCli(cliArgs, cwd);
      return formatResult(res);
    }

    case "powersync_deploy_sync_config": {
      const cliArgs = ["deploy", "sync-config"];
      if (args.dryRun) cliArgs.push("--dry-run");
      const res = await runPowerSyncCli(cliArgs, cwd);
      return formatResult(res);
    }

    case "powersync_generate_schema": {
      const cliArgs = ["generate", "schema"];
      if (args.language) cliArgs.push("--language", args.language);
      if (args.outputPath) cliArgs.push("--output", args.outputPath);
      const res = await runPowerSyncCli(cliArgs, cwd);
      return formatResult(res);
    }

    case "powersync_local_docker": {
      const res = await runPowerSyncCli(["docker", args.action], cwd);
      return formatResult(res);
    }

    default:
      return {
        content: [{ type: "text", text: `Unknown tool: ${name}` }],
        isError: true,
      };
  }
}

function send(msg) {
  process.stdout.write(JSON.stringify(msg) + "\n");
}

const rl = readline.createInterface({ input: process.stdin, terminal: false });

rl.on("line", async (line) => {
  const trimmed = line.trim();
  if (!trimmed) return;

  let req;
  try {
    req = JSON.parse(trimmed);
  } catch {
    return;
  }

  const { id, method, params } = req;

  if (method === "notifications/initialized" || id === undefined) {
    return;
  }

  try {
    if (method === "initialize") {
      send({
        jsonrpc: "2.0",
        id,
        result: {
          protocolVersion: PROTOCOL_VERSION,
          capabilities: { tools: {} },
          serverInfo: SERVER_INFO,
        },
      });
    } else if (method === "ping") {
      send({ jsonrpc: "2.0", id, result: {} });
    } else if (method === "tools/list") {
      send({ jsonrpc: "2.0", id, result: { tools: TOOLS } });
    } else if (method === "tools/call") {
      const result = await handleToolCall(params?.name, params?.arguments);
      send({ jsonrpc: "2.0", id, result });
    } else {
      send({
        jsonrpc: "2.0",
        id,
        error: { code: -32601, message: `Method not found: ${method}` },
      });
    }
  } catch (err) {
    send({
      jsonrpc: "2.0",
      id,
      error: { code: -32603, message: err instanceof Error ? err.message : String(err) },
    });
  }
});