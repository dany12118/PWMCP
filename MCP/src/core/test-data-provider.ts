import { readFile, readdir } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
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

export interface TestData {
  name: string;
  data: Record<string, unknown>;
}

export async function getTestData(dataFile: string): Promise<TestData[]> {
  logger.info("Fetching test data", { dataFile });

  try {
    // Support both direct file paths and patterns
    if (dataFile.includes("*")) {
      return await getTestDataByPattern(dataFile);
    } else {
      return await getTestDataByFile(dataFile);
    }
  } catch (error) {
    logger.error("Failed to fetch test data", error, { dataFile });
    throw error;
  }
}

async function getTestDataByFile(filePath: string): Promise<TestData[]> {
  // Validate path to prevent traversal
  if (filePath.includes("..") || filePath.startsWith("/")) {
    throw new Error("Invalid file path: path traversal not allowed");
  }

  const fullPath = join(getPAutomationCwd(), filePath);
  
  try {
    const content = await readFile(fullPath, "utf8");
    
    // Try to parse as JSON
    if (filePath.endsWith(".json")) {
      const parsed = JSON.parse(content);
      return Array.isArray(parsed) ? parsed : [{ name: "default", data: parsed }];
    }
    
    // Try to parse as CSV-like format
    if (filePath.endsWith(".csv")) {
      return parseCSV(content);
    }
    
    throw new Error("Unsupported file format. Use .json or .csv");
  } catch (error) {
    logger.error("Failed to read test data file", error, { filePath });
    throw error;
  }
}

async function getTestDataByPattern(pattern: string): Promise<TestData[]> {
  const baseDir = pattern.split("*")[0];
  const dataDir = join(getPAutomationCwd(), baseDir);

  try {
    const files = await readdir(dataDir);
    const dataFiles = files.filter((f) => f.endsWith(".json") || f.endsWith(".csv"));

    const allData: TestData[] = [];
    for (const file of dataFiles.slice(0, 50)) {
      const data = await getTestDataByFile(join(baseDir, file));
      allData.push(...data);
    }

    return allData;
  } catch (error) {
    logger.error("Failed to read test data directory", error, { pattern });
    throw error;
  }
}

function parseCSV(content: string): TestData[] {
  const lines = content.trim().split("\n");
  if (lines.length < 2) {
    throw new Error("CSV must have headers and at least one data row");
  }

  const headers = lines[0].split(",").map((h) => h.trim());
  const data: TestData[] = [];

  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(",").map((v) => v.trim());
    const row: Record<string, unknown> = {};

    for (let j = 0; j < headers.length; j++) {
      row[headers[j]] = values[j] || null;
    }

    data.push({
      name: `row_${i}`,
      data: row,
    });
  }

  return data;
}
