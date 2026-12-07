import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StdioClientTransport } from "@modelcontextprotocol/sdk/client/stdio.js";
import ExcelJS from "exceljs";

test("reads stories and saves client-generated Excel and Playwright files", async () => {
  const root = await mkdtemp(join(process.cwd(), "tests", "story-fixture-"));
  const client = new Client({ name: "story-test", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(process.cwd(), "dist", "server.js")],
    cwd: root,
    env: { ...process.env, PAUTOMATION_PATH: root },
    stderr: "pipe",
  });
  try {
    await mkdir(join(root, "user_Stories"));
    await writeFile(join(root, "user_Stories", "login"), "Story ID: US-1001\nAC: Log in successfully.");
    await client.connect(transport);
    const read = await client.callTool({ name: "read_user_story", arguments: { fileName: "login" } });
    assert.match(read.content[0].text, /US-1001/);
    const traversal = await client.callTool({ name: "read_user_story", arguments: { fileName: "../outside" } });
    assert.equal(traversal.isError, true);

    const args = {
      fileName: "login",
      storyId: "US-1001",
      applicationUrl: "https://example.test",
      selectorEvidence: ["LoginPage from the application"],
      cases: [{ title: "Valid login", steps: ["Enter credentials", "Select login"], expectedResult: "Dashboard appears", tags: ["login", "smoke"] }],
      testCode: 'import { test, expect } from "@playwright/test";\ntest("US-1001 @smoke", async ({ page }) => { await page.goto("/login"); await expect(page).toHaveURL(/login/); });\n',
    };
    const missingDetails = await client.callTool({ name: "save_story_tests", arguments: { ...args, selectorEvidence: [] } });
    assert.equal(missingDetails.isError, true);
    const wrongStory = await client.callTool({ name: "save_story_tests", arguments: { ...args, storyId: "US-9999" } });
    assert.equal(wrongStory.isError, true);
    const saved = await client.callTool({ name: "save_story_tests", arguments: args });
    assert.notEqual(saved.isError, true, JSON.stringify(saved.content));
    assert.equal(saved.structuredContent.verified, false);
    assert.equal(await readFile(saved.structuredContent.testPath, "utf8"), args.testCode);
    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.readFile(saved.structuredContent.workbookPath);
    const row = workbook.getWorksheet("Test Cases").getRow(2);
    assert.deepEqual(row.values.slice(1), [1, "Valid login", "1. Enter credentials\n2. Select login", "Dashboard appears", "US-1001, login, smoke"]);
    const duplicate = await client.callTool({ name: "save_story_tests", arguments: args });
    assert.equal(duplicate.isError, true);
    assert.equal(await readFile(saved.structuredContent.testPath, "utf8"), args.testCode);

    await writeFile(join(root, "user_Stories", "draft"), "Story ID: US-2002");
    const draftArgs = {
      fileName: "draft",
      storyId: "US-2002",
      mode: "draft",
      applicationUrl: "https://example.com/login",
      cases: [
        { title: "Valid login", steps: ["Enter credentials"], expectedResult: "Dashboard appears", tags: ["login"] },
        { title: 'Invalid "password"', steps: ["Enter invalid password\nand submit"], expectedResult: "Error appears", tags: ["negative"] },
      ],
    };
    const draft = await client.callTool({ name: "save_story_tests", arguments: draftArgs });
    assert.notEqual(draft.isError, true, JSON.stringify(draft.content));
    assert.equal(draft.structuredContent.mode, "draft");
    const code = await readFile(draft.structuredContent.testPath, "utf8");
    assert.equal((code.match(/test\.skip\(/g) || []).length, 2);
    assert.match(code, /https:\/\/example\.com\/login/);
    assert.match(code, /Invalid \\"password\\"/);
    const draftWorkbook = new ExcelJS.Workbook();
    await draftWorkbook.xlsx.readFile(draft.structuredContent.workbookPath);
    assert.equal(draftWorkbook.getWorksheet("Test Cases").getRow(3).getCell(5).value, "US-2002, negative");
    const missingRunnable = await client.callTool({ name: "save_story_tests", arguments: { ...draftArgs, mode: "runnable" } });
    assert.equal(missingRunnable.isError, true);
  } finally {
    await client.close();
    await rm(root, { recursive: true, force: true });
  }
});

test("runs Playwright files and reports passing and failing results over stdio", async () => {
  const directory = await mkdtemp(join(process.cwd(), "tests", "mcp-fixture-"));
  const client = new Client({ name: "pmcp-test", version: "1.0.0" });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [join(process.cwd(), "dist", "server.js")],
    cwd: directory,
    stderr: "pipe",
  });

  try {
    const passing = join(directory, "passing test.spec.ts");
    const failing = join(directory, "failing.spec.ts");
    await writeFile(join(directory, "playwright.config.ts"), `
      import { defineConfig } from "@playwright/test";
      export default defineConfig({ testDir: ".", outputDir: "test-results" });
    `);
    await writeFile(passing, `
      import { test, expect } from "@playwright/test";
      test("passes", () => {
        console.log("stdout marker");
        console.error("stderr marker");
        expect(1).toBe(1);
      });
    `);
    await writeFile(failing, `
      import { test, expect } from "@playwright/test";
      test.use({ trace: "on", screenshot: "only-on-failure" });
      test("fails", async ({ page }) => {
        await page.setContent("<h1>Actual page</h1>");
        await expect(page.getByText("Missing text")).toBeVisible({ timeout: 500 });
      });
    `);

    await client.connect(transport);
    const { tools } = await client.listTools();
    assert.ok(tools.some((tool) => tool.name === "run_test"));
    assert.ok(tools.some((tool) => tool.name === "analyze_failure"));
    assert.ok(tools.some((tool) => tool.name === "generate_test"));

    const empty = await client.callTool({ name: "analyze_failure", arguments: {} });
    assert.equal(empty.structuredContent.status, "insufficient_evidence");
    assert.match(empty.structuredContent.warnings.join(" "), /missing/i);

    const passed = await client.callTool({ name: "run_test", arguments: { testFile: passing } });
    assert.notEqual(passed.isError, true, JSON.stringify(passed.content));
    assert.equal(passed.structuredContent.status, "completed");
    assert.equal(passed.structuredContent.result, "passed");
    assert.equal(passed.structuredContent.exitCode, 0);
    assert.match(passed.structuredContent.stdout, /stdout marker/);
    assert.match(passed.structuredContent.stderr, /stderr marker/);

    const failed = await client.callTool({ name: "run_test", arguments: { testFile: failing } });
    assert.equal(failed.isError, true);
    assert.equal(failed.structuredContent.status, "completed");
    assert.equal(failed.structuredContent.result, "failed");
    assert.notEqual(failed.structuredContent.exitCode, 0);
    assert.match(failed.structuredContent.stdout, /fails/);

    const analysis = await client.callTool({
      name: "analyze_failure",
      arguments: { logs: failed.structuredContent.stdout + failed.structuredContent.stderr },
    });
    assert.notEqual(analysis.isError, true, JSON.stringify(analysis.content));
    assert.equal(analysis.structuredContent.status, "possible_cause");
    assert.match(analysis.structuredContent.rootCause, /assertion|timed out/i);
    assert.equal(analysis.structuredContent.tracesRead, 1, JSON.stringify({ analysis: analysis.structuredContent, logs: failed.structuredContent }));
    assert.ok(analysis.content.some((item) => item.type === "image" && item.mimeType === "image/png"));

    const artifactDirectory = join(directory, "test-results", dirname(analysis.structuredContent.screenshots[0]));
    await rm(join(artifactDirectory, "error-context.md"));
    const traceOnly = await client.callTool({ name: "analyze_failure", arguments: {} });
    assert.equal(traceOnly.structuredContent.status, "possible_cause");
    assert.match(traceOnly.structuredContent.rootCause, /assertion|timed out/i);

    await writeFile(join(artifactDirectory, "trace.zip"), "invalid zip");
    const invalidTrace = await client.callTool({ name: "analyze_failure", arguments: {} });
    assert.equal(invalidTrace.isError, true);
    assert.match(invalidTrace.content[0].text, /analysis failed/i);

    const missing = await client.callTool({ name: "run_test", arguments: { testFile: join(directory, "missing.spec.ts") } });
    assert.equal(missing.isError, true);
    assert.equal(missing.structuredContent.result, "failed");

    const invalid = await client.callTool({ name: "run_test", arguments: { testFile: "--help" } });
    assert.equal(invalid.isError, true);
    if (process.platform === "win32") {
      const unsafe = await client.callTool({ name: "run_test", arguments: { testFile: "test&echo injected" } });
      assert.equal(unsafe.isError, true);
    }

    const generated = await client.callTool({
      name: "generate_test",
      arguments: {
        userStory: "User can search for products by name",
        acceptanceCriteria: [
          "Given I am on the search page, When I enter a product name, Then I should see matching results",
          "Given I see search results, When I click on a product, Then I should see the product details",
          "Given I have no search results, When I see the empty state, Then I should see a suggestion to try different keywords",
        ],
      },
    });
    assert.notEqual(generated.isError, true, JSON.stringify(generated.content));
    assert.equal(generated.structuredContent.testCount, 3);
    assert.match(generated.structuredContent.filePath, /search\.spec\.ts$/);
  } finally {
    await client.close();
    await rm(directory, { recursive: true, force: true });
  }
});
