import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative } from "node:path";
import { open as openZip } from "yauzl";

const MAX_FILES = 500;
const MAX_ARTIFACT_BYTES = 2 * 1024 * 1024;
const MAX_SCREENSHOTS = 4;
const MAX_TRACES = 3;
const MAX_LOGS = 5;

type Screenshot = { path: string; data: string; mimeType: "image/png" | "image/jpeg" };

export async function analyzeFailure(logs: string) {
  const root = join(process.cwd(), "test-results");
  const warnings: string[] = [];
  const files: string[] = [];

  async function visit(directory: string): Promise<void> {
    const entries = await readdir(directory, { withFileTypes: true });
    for (const entry of entries.sort((a, b) => a.name.localeCompare(b.name))) {
      if (files.length >= MAX_FILES) {
        warnings.push(`Artifact scan stopped after ${MAX_FILES} files.`);
        return;
      }
      const path = join(directory, entry.name);
      if (entry.isDirectory()) await visit(path);
      else if (entry.isFile()) files.push(path);
    }
  }

  try {
    await visit(root);
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code === "ENOENT") {
      warnings.push("The test-results folder is missing or changed during the scan.");
    } else {
      throw error;
    }
  }

  const logFiles = files.filter((path) => /\.(?:log|txt)$/i.test(path) || path.endsWith("error-context.md"));
  const traceFiles = files.filter((path) => /(?:^|[\\/])trace[^\\/]*\.zip$/i.test(path));
  const imageFiles = files.filter((path) => /\.(?:png|jpe?g)$/i.test(path));
  if (logFiles.length > MAX_LOGS) warnings.push(`Only the first ${MAX_LOGS} log files were read.`);
  if (traceFiles.length > MAX_TRACES) warnings.push(`Only the first ${MAX_TRACES} trace archives were read.`);
  if (imageFiles.length > MAX_SCREENSHOTS) warnings.push(`Only the first ${MAX_SCREENSHOTS} screenshots were read.`);

  const evidence = [logs];
  for (const path of logFiles.slice(0, MAX_LOGS)) {
    if ((await stat(path)).size > MAX_ARTIFACT_BYTES) {
      warnings.push(`Skipped oversized log: ${relative(root, path)}`);
      continue;
    }
    evidence.push(await readFile(path, "utf8"));
  }
  let tracesRead = 0;
  for (const path of traceFiles.slice(0, MAX_TRACES)) {
    if ((await stat(path)).size > MAX_ARTIFACT_BYTES * 16) {
      warnings.push(`Skipped oversized trace archive: ${relative(root, path)}`);
      continue;
    }
    const trace = await readTraceErrors(path);
    tracesRead++;
    evidence.push(...trace.errors);
    warnings.push(...trace.warnings.map((warning) => `${relative(root, path)}: ${warning}`));
  }

  const screenshots: Screenshot[] = [];
  for (const path of imageFiles.slice(0, MAX_SCREENSHOTS)) {
    if ((await stat(path)).size > MAX_ARTIFACT_BYTES) {
      warnings.push(`Skipped oversized screenshot: ${relative(root, path)}`);
      continue;
    }
    screenshots.push({
      path: relative(root, path),
      data: (await readFile(path)).toString("base64"),
      mimeType: extname(path).toLowerCase() === ".png" ? "image/png" : "image/jpeg",
    });
  }

  const lines = evidence.join("\n").replace(/\u001b\[[0-9;]*m/g, "").split(/\r?\n/);
  const meaningful = lines.map((line) => line.trim()).filter(Boolean);
  const candidates: Array<{ pattern: RegExp; cause: string }> = [
    { pattern: /(?:Test timeout|Timeout \d+(?:\.\d+)?(?:ms|s) exceeded|TimeoutError|timed out)/i, cause: "A test or operation timed out; the expected condition may not have been reached." },
    { pattern: /(?:net::ERR_|ERR_CONNECTION_|Navigation failed)/i, cause: "A navigation or network request failed." },
    { pattern: /(?:Executable doesn't exist|browserType\.launch)/i, cause: "The browser could not be launched; check the Playwright browser installation and environment." },
    { pattern: /(?:Error: No tests found|No tests found)/i, cause: "Playwright did not find a matching test." },
    { pattern: /(?:Error:\s*expect\(|expect\(.*\)\.(?:toBe|toHave|toEqual)|Expected:|AssertionError)/i, cause: "A test assertion failed; the actual state differed from the expected state." },
    { pattern: /(?:^|\s)(?:Error|TypeError|ReferenceError):\s+\S/i, cause: "The test reported an error; inspect the cited message and surrounding logs." },
  ];
  let cause = "Insufficient evidence to identify a likely cause from the logs and trace errors.";
  let citedEvidence: string | null = null;
  for (const candidate of candidates) {
    const match = meaningful.find((line) => candidate.pattern.test(line));
    if (match) {
      cause = candidate.cause;
      citedEvidence = match.slice(0, 300);
      break;
    }
  }

  return {
    analysis: {
      status: citedEvidence ? "possible_cause" : "insufficient_evidence",
      rootCause: cause,
      evidence: citedEvidence,
      screenshots: screenshots.map((image) => image.path),
      tracesRead,
      warnings,
    },
    screenshots,
  };
}

function readTraceErrors(path: string): Promise<{ errors: string[]; warnings: string[] }> {
  return new Promise((resolve, reject) => {
    openZip(path, { lazyEntries: true }, (openError, zip) => {
      if (openError || !zip) {
        reject(openError ?? new Error(`Could not open trace archive: ${path}`));
        return;
      }
      const errors: string[] = [];
      const warnings: string[] = [];
      let totalBytes = 0;
      zip.on("error", reject);
      zip.on("end", () => resolve({ errors, warnings }));
      zip.on("entry", (entry) => {
        if (!entry.fileName.endsWith(".trace")) {
          zip.readEntry();
          return;
        }
        if (totalBytes + entry.uncompressedSize > MAX_ARTIFACT_BYTES) {
          warnings.push(`Skipped oversized trace entry: ${entry.fileName}`);
          zip.readEntry();
          return;
        }
        totalBytes += entry.uncompressedSize;
        zip.openReadStream(entry, (streamError, stream) => {
          if (streamError || !stream) {
            zip.close();
            reject(streamError ?? new Error(`Could not read trace entry: ${entry.fileName}`));
            return;
          }
          const chunks: Buffer[] = [];
          stream.on("data", (chunk: Buffer) => chunks.push(chunk));
          stream.on("error", (error) => { zip.close(); reject(error); });
          stream.on("end", () => {
            for (const line of Buffer.concat(chunks).toString("utf8").split("\n")) {
              if (!line.trim()) continue;
              let event: unknown;
              try {
                event = JSON.parse(line);
              } catch {
                zip.close();
                reject(new Error(`Invalid JSON in trace entry: ${entry.fileName}`));
                return;
              }
              if (typeof event !== "object" || event === null) continue;
              if ("error" in event && event.error) {
                errors.push(traceErrorMessage(event.error));
              }

              function traceErrorMessage(error: unknown): string {
                if (typeof error === "string") return error;
                if (typeof error === "object" && error !== null) {
                  if ("message" in error && typeof error.message === "string") return error.message;
                  if ("error" in error && error.error) return traceErrorMessage(error.error);
                }
                return JSON.stringify(error);
              }
            }
            zip.readEntry();
          });
        });
      });
      zip.readEntry();
    });
  });
}
