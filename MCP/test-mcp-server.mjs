#!/usr/bin/env node

/**
 * MCP Server Diagnostic & Verification Script
 * 
 * Purpose: Verify that the MCP server is properly configured and functional
 * Run this script to diagnose issues before connecting to Copilot
 * 
 * Usage: node test-mcp-server.mjs
 */

import fs from "fs";
import path from "path";
import { spawn } from "child_process";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = __dirname;
const DIST_DIR = path.join(PROJECT_ROOT, "dist");
const SERVER_JS = path.join(DIST_DIR, "server.js");

// Color output helpers
const colors = {
  reset: "\x1b[0m",
  green: "\x1b[32m",
  red: "\x1b[31m",
  yellow: "\x1b[33m",
  blue: "\x1b[36m",
  bold: "\x1b[1m",
};

function log(type, message) {
  const timestamp = new Date().toLocaleTimeString();
  switch (type) {
    case "success":
      console.log(`${colors.green}✓${colors.reset} [${timestamp}] ${message}`);
      break;
    case "error":
      console.log(
        `${colors.red}✗${colors.reset} [${timestamp}] ${colors.red}${message}${colors.reset}`
      );
      break;
    case "warning":
      console.log(
        `${colors.yellow}⚠${colors.reset} [${timestamp}] ${colors.yellow}${message}${colors.reset}`
      );
      break;
    case "info":
      console.log(`${colors.blue}ℹ${colors.reset} [${timestamp}] ${message}`);
      break;
    case "section":
      console.log(
        `\n${colors.bold}${colors.blue}═══ ${message} ═══${colors.reset}\n`
      );
      break;
  }
}

async function checkPrerequisites() {
  log("section", "Prerequisites Check");

  // Check Node.js version
  const nodeVersion = process.version;
  const major = parseInt(nodeVersion.split(".")[0].substring(1));
  if (major >= 20) {
    log("success", `Node.js version: ${nodeVersion}`);
  } else {
    log("error", `Node.js version ${nodeVersion} is too old (need >= 20.19.0)`);
    return false;
  }

  // Check npm
  try {
    const { execSync } = await import("child_process");
    const npmVersion = execSync("npm --version", { encoding: "utf8" }).trim();
    log("success", `npm version: ${npmVersion}`);
  } catch (e) {
    log("error", "npm not found or not in PATH");
    return false;
  }

  return true;
}

async function checkBuild() {
  log("section", "Build Check");

  // Check if dist directory exists
  if (!fs.existsSync(DIST_DIR)) {
    log("error", `dist directory not found at ${DIST_DIR}`);
    log("info", "Run: npm run build");
    return false;
  }
  log("success", `dist directory exists`);

  // Check if server.js exists
  if (!fs.existsSync(SERVER_JS)) {
    log("error", `server.js not found at ${SERVER_JS}`);
    log("info", "Run: npm run build");
    return false;
  }
  log("success", `server.js exists`);

  // Check if other modules exist
  const requiredModules = [
    "failure-analysis.js",
    "test-generator.js",
    "package.json",
  ];
  for (const module of requiredModules) {
    const modulePath = path.join(DIST_DIR, module);
    if (!fs.existsSync(modulePath)) {
      log("warning", `${module} not found (expected at ${modulePath})`);
    }
  }

  return true;
}

async function checkDependencies() {
  log("section", "Dependencies Check");

  const packageJsonPath = path.join(PROJECT_ROOT, "package.json");
  if (!fs.existsSync(packageJsonPath)) {
    log("error", `package.json not found at ${packageJsonPath}`);
    return false;
  }

  const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, "utf8"));

  // Check required dependencies
  const requiredDeps = ["@modelcontextprotocol/sdk", "zod", "playwright"];
  for (const dep of requiredDeps) {
    if (packageJson.dependencies[dep]) {
      log("success", `${dep}: ${packageJson.dependencies[dep]}`);
    } else {
      log("warning", `${dep} not in dependencies`);
    }
  }

  // Check node_modules
  const nodeModulesPath = path.join(PROJECT_ROOT, "node_modules");
  if (!fs.existsSync(nodeModulesPath)) {
    log("error", `node_modules not found. Run: npm install`);
    return false;
  }
  log("success", `node_modules exists`);

  return true;
}

async function checkConfiguration() {
  log("section", "Configuration Check");

  const appDataPath =
    process.env.APPDATA || path.join(process.env.HOME || "", "AppData");
  const claudeConfigPath = path.join(
    appDataPath,
    "Claude",
    "claude_desktop_config.json"
  );

  log("info", `Looking for config at: ${claudeConfigPath}`);

  if (!fs.existsSync(claudeConfigPath)) {
    log("warning", `Config file not found`);
    log("info", `Create it at: ${claudeConfigPath}`);
    log("info", `See claudeDesktopConfig.json.example for template`);
    return false;
  }

  log("success", `Config file exists`);

  try {
    const config = JSON.parse(fs.readFileSync(claudeConfigPath, "utf8"));

    if (!config.mcpServers) {
      log("error", `Config missing 'mcpServers' key`);
      return false;
    }

    if (!config.mcpServers.pmcp) {
      log("error", `Config missing 'pmcp' server definition`);
      log("info", `Add this to mcpServers:`);
      log(
        "info",
        `  "pmcp": { "command": "node", "args": ["${SERVER_JS}"] }`
      );
      return false;
    }

    const pmcpConfig = config.mcpServers.pmcp;
    log("success", `pmcp server configured`);
    log("info", `  command: ${pmcpConfig.command}`);
    if (pmcpConfig.args && pmcpConfig.args.length > 0) {
      log("info", `  args: ${pmcpConfig.args.join(" ")}`);

      // Check if path is correct
      const serverPath = pmcpConfig.args[0];
      if (serverPath === SERVER_JS || serverPath === SERVER_JS.replace(/\\/g, "/")) {
        log("success", `Server path is correct`);
      } else {
        log("warning", `Server path mismatch`);
        log("info", `  Expected: ${SERVER_JS}`);
        log("info", `  Got: ${serverPath}`);
      }
    }

    return true;
  } catch (e) {
    log("error", `Config is invalid JSON: ${e.message}`);
    return false;
  }
}

async function testServerStartup() {
  log("section", "Server Startup Test");

  return new Promise((resolve) => {
    log("info", `Starting server: node ${SERVER_JS}`);

    const server = spawn("node", [SERVER_JS], {
      stdio: ["pipe", "pipe", "pipe"],
      timeout: 5000,
    });

    let outputReceived = false;
    let errorOutput = "";

    const timer = setTimeout(() => {
      log("success", `Server started successfully (stdio transport ready)`);
      outputReceived = true;
      server.kill();
      resolve(true);
    }, 2000);

    server.stdout.on("data", (data) => {
      outputReceived = true;
      log("info", `Server output: ${data.toString().trim()}`);
    });

    server.stderr.on("data", (data) => {
      errorOutput += data.toString();
      log("warning", `Server stderr: ${data.toString().trim()}`);
    });

    server.on("error", (error) => {
      clearTimeout(timer);
      log("error", `Failed to start server: ${error.message}`);
      resolve(false);
    });

    server.on("close", (code) => {
      clearTimeout(timer);
      if (!outputReceived && errorOutput) {
        log("error", `Server exited with code ${code}`);
        log("info", `Error output: ${errorOutput}`);
        resolve(false);
      } else {
        resolve(true);
      }
    });
  });
}

async function testMCPProtocol() {
  log("section", "MCP Protocol Test");

  return new Promise((resolve) => {
    log("info", "Initiating server and testing MCP protocol...");

    const server = spawn("node", [SERVER_JS], {
      stdio: ["pipe", "pipe", "pipe"],
    });

    let protocolWorked = false;
    const timeout = setTimeout(() => {
      server.kill();
      if (!protocolWorked) {
        log("warning", "Protocol test timed out");
        resolve(false);
      }
    }, 5000);

    // Send MCP initialize message
    const initMessage = {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "diagnostic-test", version: "1.0.0" },
      },
    };

    log("info", "Sending MCP initialize request...");
    server.stdin.write(JSON.stringify(initMessage) + "\n");

    server.stdout.on("data", (data) => {
      const response = data.toString().trim();
      if (response.includes('"method":"initialize"') || response.includes("serverInfo")) {
        log("success", "Server responded to initialize");
        protocolWorked = true;
      }
      if (response.includes("error")) {
        log("error", `Protocol error: ${response}`);
      }
    });

    server.stderr.on("data", (data) => {
      log("warning", `Server error: ${data.toString()}`);
    });

    setTimeout(() => {
      clearTimeout(timeout);
      server.kill();
      resolve(protocolWorked);
    }, 3000);
  });
}

async function runAllChecks() {
  console.log(
    `\n${colors.bold}${colors.blue}MCP Server Diagnostic Tool${colors.reset}`
  );
  console.log(`Project: ${PROJECT_ROOT}\n`);

  const results = {
    prerequisites: await checkPrerequisites(),
    build: await checkBuild(),
    dependencies: await checkDependencies(),
    configuration: await checkConfiguration(),
    startup: await testServerStartup(),
    protocol: await testMCPProtocol(),
  };

  // Summary
  log("section", "Diagnostic Summary");

  const checks = [
    { name: "Prerequisites", passed: results.prerequisites },
    { name: "Build", passed: results.build },
    { name: "Dependencies", passed: results.dependencies },
    { name: "Configuration", passed: results.configuration },
    { name: "Server Startup", passed: results.startup },
    { name: "MCP Protocol", passed: results.protocol },
  ];

  for (const check of checks) {
    if (check.passed) {
      log("success", `${check.name}: PASSED`);
    } else {
      log("error", `${check.name}: FAILED`);
    }
  }

  const allPassed = Object.values(results).every((r) => r);

  console.log();
  if (allPassed) {
    log("success", "All checks passed! ✨");
    log("info", "Your MCP server is ready to connect to Copilot.");
    log("info", "Restart Copilot and verify the pmcp server is connected.");
    process.exit(0);
  } else {
    log("error", "Some checks failed. See above for details.");
    log("info", "Fix the issues and run this script again.");
    process.exit(1);
  }
}

// Run diagnostics
runAllChecks().catch((error) => {
  log("error", `Unexpected error: ${error.message}`);
  process.exit(1);
});
