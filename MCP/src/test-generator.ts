import { writeFile } from "node:fs/promises";
import { join, resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

// PAutomation working directory (sibling of MCP folder)
// Can be overridden with PAUTOMATION_PATH environment variable
const __dirname = dirname(fileURLToPath(import.meta.url));
const getPAutomationCwd = (): string => {
  if (process.env.PAUTOMATION_PATH) {
    return process.env.PAUTOMATION_PATH;
  }
  return resolve(__dirname, '..', '..', 'PAutomation');
};

interface TestGenerationRequest {
  userStory: string;
  acceptanceCriteria: string[];
}

interface GeneratedTest {
  filePath: string;
  pageName: string;
  className: string;
  testCount: number;
}

function extractPageName(userStory: string): string {
  const keywords = ["search", "login", "register", "profile", "dashboard", "checkout", "cart", "filter", "sort", "product", "home"];
  for (const keyword of keywords) {
    if (userStory.toLowerCase().includes(keyword)) return keyword;
  }
  const match = userStory.match(/(?:^|\s)([a-z]+)(?:\s+can|\s+is|\s+should)/i);
  return match ? match[1].toLowerCase() : "feature";
}

export async function generateTest(request: TestGenerationRequest): Promise<GeneratedTest> {
  const pageName = extractPageName(request.userStory);
  const className = `${pageName.charAt(0).toUpperCase()}${pageName.slice(1)}Page`;
  const testFileName = `${camelToKebab(pageName)}.spec.ts`;
  const pageFileName = `pages/${camelToKebab(pageName)}.page.ts`;
  const pautomationRoot = getPAutomationCwd();
  const filePath = join(pautomationRoot, 'tests', 'e2e', testFileName);
  const pageFilePath = join(pautomationRoot, 'tests', 'pages', pageFileName);

  const pageCode = generatePageObjectModel(className, request.acceptanceCriteria);
  const testCode = generateTestFile(className, pageName, request.userStory, request.acceptanceCriteria);

  const pageDir = join(pautomationRoot, 'tests', 'pages');
  try {
    await writeFile(pageFilePath, pageCode, "utf8");
  } catch (error) {
    if (error instanceof Error && "code" in error && error.code !== "ENOENT") throw error;
  }

  await writeFile(filePath, testCode, "utf8");

  return {
    filePath,
    pageName,
    className,
    testCount: request.acceptanceCriteria.length,
  };
}

function camelToKebab(str: string): string {
  return str.replace(/([a-z])([A-Z])/g, "$1-$2").toLowerCase();
}

function extractSelectors(criteria: string): Array<{ name: string; selector: string }> {
  const selectors: Array<{ name: string; selector: string }> = [];
  const patterns = [
    { regex: /(?:click|tap)\s+(?:the\s+)?(["\'])?([^"\']+)\1/gi, prefix: "button" },
    { regex: /(?:fill|enter|type)\s+(["\'])?([^"\']+)\1\s+(?:with|into)/gi, prefix: "input" },
    { regex: /(?:see|see that the|assert)\s+(["\'])?([^"\']+)\1/gi, prefix: "text" },
  ];

  for (const { regex, prefix } of patterns) {
    let match;
    while ((match = regex.exec(criteria)) !== null) {
      const element = match[2].trim();
      const name = `${prefix}_${camelToKebab(element).replace(/-/g, "_")}`;
      const selector = `[data-testid="${camelToKebab(element)}"]`;
      if (!selectors.some((s) => s.name === name)) {
        selectors.push({ name, selector });
      }
    }
  }

  return selectors.slice(0, 5);
}

function generatePageObjectModel(className: string, criteria: string[]): string {
  const selectors = criteria.flatMap((c) => extractSelectors(c));
  const uniqueSelectors = Array.from(
    new Map(selectors.map((s) => [s.name, s])).values(),
  );

  const selectorCode = uniqueSelectors
    .map((s) => `  ${s.name} = '${s.selector}';`)
    .join("\n");

  const methodCode = uniqueSelectors
    .map((s) => {
      const methodName = s.name.replace(/_/g, "");
      return `
  async ${methodName}() {
    return this.page.locator('${s.selector}');
  }`;
    })
    .join("\n");

  return `import { Page } from "@playwright/test";

export class ${className} {
  constructor(private page: Page) {}

${selectorCode}

${methodCode}
}
`;
}

function generateTestFile(
  className: string,
  pageName: string,
  userStory: string,
  criteria: string[],
): string {
  const testCases = criteria.map((criterion, index) => {
    const title = criterion.replace(/^(?:Given|When|Then|And)\s+/, "").slice(0, 60);
    return `  test("${pageName} - Criterion ${index + 1}: ${title}", async ({ page }) => {
    const ${camelToKebab(pageName).replace(/-/g, "")} = new ${className}(page);
    
    // TODO: Implement test based on acceptance criteria:
    // ${criterion}
    
    // Example:
    // await page.goto("https://example.com");
    // await ${camelToKebab(pageName).replace(/-/g, "")}.interact with page
    // await expect(something).toBeVisible();
  });`;
  });

  return `import { test, expect, Page } from "@playwright/test";
import { ${className} } from "./pages/${camelToKebab(pageName)}.page";

test.describe("${userStory}", () => {
${testCases.join("\n\n")}
});
`;
}
