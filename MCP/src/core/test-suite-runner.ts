import { spawn } from "node:child_process";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import { logger } from "../utils/logger.js";

// PAutomation working directory (sibling of MCP folder)
// Can be overridden with PAUTOMATION_PATH environment variable
const __dirname = dirname(fileURLToPath(import.meta.url));
const getPAutomationCwd = (): string => {
  if (process.env.PAUTOMATION_PATH) {
    return process.env.PAUTOMATION_PATH;
  }
  return resolve(__dirname, '..', '..', 'PAutomation');
};

export async function runTestSuite(pattern: string, browser: string = "chromium") {
  logger.info("Starting test suite execution", { pattern, browser });

  const isWindows = process.platform === "win32";
  const filePattern = isWindows ? pattern.replaceAll("\\", "/") : pattern;
  const command = isWindows ? (process.env.ComSpec || "cmd.exe") : "npx";
  const args = isWindows
    ? ["/d", "/s", "/c", `"npx.cmd playwright test "${filePattern}" --project=${browser}""`]
    : ["playwright", "test", filePattern, `--project=${browser}`];

  return new Promise<{
    status: "completed" | "error";
    result: "passed" | "failed";
    exitCode: number | null;
    signal: NodeJS.Signals | null;
    stdout: string;
    stderr: string;
    error: string | null;
    testsPassed: number;
    testsFailed: number;
    testsSkipped: number;
    duration: number;
  }>((resolve) => {
    const startTime = Date.now();
    const child = spawn(command, args, {
      windowsVerbatimArguments: isWindows,
      stdio: ["ignore", "pipe", "pipe"],
      cwd: getPAutomationCwd(),
    });

    let stdout = "";
    let stderr = "";
    let error: string | null = null;

    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => { stdout += chunk; });
    child.stderr.on("data", (chunk: string) => { stderr += chunk; });
    child.on("error", (cause) => { error = cause.message; });

    child.on("close", (exitCode, signal) => {
      const duration = Date.now() - startTime;
      
      const passedMatch = stdout.match(/(\d+) passed/);
      const failedMatch = stdout.match(/(\d+) failed/);
      const skippedMatch = stdout.match(/(\d+) skipped/);

      const result = {
        status: error || signal ? "error" as const : "completed" as const,
        result: !error && !signal && exitCode === 0 ? "passed" as const : "failed" as const,
        exitCode,
        signal,
        stdout,
        stderr,
        error,
        testsPassed: passedMatch ? parseInt(passedMatch[1], 10) : 0,
        testsFailed: failedMatch ? parseInt(failedMatch[1], 10) : 0,
        testsSkipped: skippedMatch ? parseInt(skippedMatch[1], 10) : 0,
        duration,
      };

      logger.info("Test suite execution completed", {
        pattern,
        browser,
        result: result.result,
        passed: result.testsPassed,
        failed: result.testsFailed,
        duration: result.duration,
      });

      resolve(result);
    });
  });
}
