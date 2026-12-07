import { mkdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { basename, isAbsolute, join, relative, resolve, sep } from "node:path";
import ExcelJS from "exceljs";

export interface StoryTestCase {
  title: string;
  steps: string[];
  expectedResult: string;
  tags: string[];
}

export function generateStoryDraft(storyId: string, url: string, cases: StoryTestCase[]): string {
  const comment = (value: string): string => value.replace(/[\r\n\u2028\u2029]/g, " ");
  const tests = cases.map((testCase, index) => {
    const title = `${storyId} - ${index + 1}. ${testCase.title}`;
    const steps = testCase.steps.map((step, i) => `  // ${i + 1}. ${comment(step)}`).join("\n");
    return `test.skip(${JSON.stringify(title)}, async ({ page }) => {
  await page.goto(process.env.LOGIN_URL || ${JSON.stringify(url)});
${steps}
  // Expected: ${comment(testCase.expectedResult)}
  // TODO: Add real selectors, actions, test data, and assertions before enabling.
});`;
  });
  return `import { test } from "@playwright/test";

// Drafts are skipped until application details and assertions are supplied.
${tests.join("\n\n")}
`;
}

function isWithin(directory: string, path: string): boolean {
  const rel = relative(directory, path);
  return rel !== "" && rel !== ".." && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
}

export async function readStory(root: string, fileName: string): Promise<string> {
  if (fileName !== basename(fileName) || fileName === "." || fileName === "..") {
    throw new Error("Story file must be a file name directly inside user_Stories.");
  }
  const directory = await realpath(join(root, "user_Stories"));
  const path = await realpath(join(directory, fileName));
  if (!isWithin(directory, path) || !(await stat(path)).isFile()) {
    throw new Error("Story file must be a regular file inside user_Stories.");
  }
  const data = await readFile(path);
  if (data.length > 100_000 || data.includes(0)) {
    throw new Error("Story must be a text file of at most 100 KB.");
  }
  const text = new TextDecoder("utf-8", { fatal: true }).decode(data);
  if (!text.trim()) throw new Error("Story file is empty.");
  return text;
}

export async function saveStoryTests(
  root: string,
  request: {
    fileName: string;
    storyId: string;
    cases: StoryTestCase[];
    testCode: string;
  },
): Promise<{ workbookPath: string; testPath: string }> {
  const story = await readStory(root, request.fileName);
  if (!story.toLowerCase().includes(request.storyId.toLowerCase())) {
    throw new Error("Story ID was not found in the story document.");
  }

  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Test Cases");
  sheet.columns = [
    { header: "Sl No", key: "number", width: 10 },
    { header: "Test Case", key: "title", width: 40 },
    { header: "Steps", key: "steps", width: 65 },
    { header: "Expected Result", key: "expectedResult", width: 55 },
    { header: "Tags", key: "tags", width: 30 },
  ];
  for (const [index, testCase] of request.cases.entries()) {
    const tags = [...new Set([request.storyId, ...testCase.tags])];
    sheet.addRow({
      number: index + 1,
      title: testCase.title,
      steps: testCase.steps.map((step, i) => `${i + 1}. ${step}`).join("\n"),
      expectedResult: testCase.expectedResult,
      tags: tags.join(", "),
    });
  }
  sheet.getRow(1).font = { bold: true };
  sheet.eachRow((row) => { row.alignment = { vertical: "top", wrapText: true }; });
  const workbookData = await workbook.xlsx.writeBuffer();

  const generatedDir = resolve(root, "tests", "e2e", "generated");
  await mkdir(generatedDir, { recursive: true });
  const outputDir = join(generatedDir, request.storyId);
  await mkdir(outputDir);
  const workbookPath = join(outputDir, "test-cases.xlsx");
  const testPath = join(outputDir, "story.spec.ts");
  try {
    await writeFile(workbookPath, Buffer.from(workbookData), { flag: "wx" });
    await writeFile(testPath, request.testCode, { flag: "wx" });
  } catch (error) {
    throw new Error(`Could not save both files in ${outputDir}; check the directory for partial output.`, { cause: error });
  }
  return { workbookPath, testPath };
}
