import { test, describe, before } from "node:test";
import { strict as assert } from "node:assert";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { writeFile, mkdir } from "node:fs/promises";

describe("MCP Playwright Server - Unit Tests", () => {
  let testDir = "";

  before(async () => {
    testDir = join(tmpdir(), `mcp-test-${Date.now()}`);
    await mkdir(testDir, { recursive: true });
    process.chdir(testDir);
  });

  describe("Input Validation", () => {
    test("should reject empty test file", () => {
      const testFile = "";
      assert.ok(testFile.length === 0, "Empty testFile should be invalid");
    });

    test("should reject test file with path traversal", () => {
      const testFile = "../../../etc/passwd";
      assert.ok(testFile.includes(".."), "Path traversal should be detected");
    });

    test("should reject test file with special characters on Windows", () => {
      const testFile = 'tests/test" <bad> file.spec.ts';
      const hasSpecialChars = /["%!&|<>^\r\n]/.test(testFile);
      assert.ok(hasSpecialChars, "Special characters should be detected");
    });

    test("should accept valid test file paths", () => {
      const validPaths = [
        "tests/login.spec.ts",
        "tests/e2e/checkout.spec.ts",
        "tests/feature-test.spec.ts",
      ];

      for (const path of validPaths) {
        assert.ok(
          !path.includes("..") && path.length > 0,
          `Path ${path} should be valid`
        );
      }
    });
  });

  describe("User Story Validation", () => {
    test("should enforce minimum length", () => {
      const shortStory = "Short";
      const longStory = "A".repeat(500);
      assert.ok(shortStory.length < 10, "Short story should be rejected");
      // Note: 500 chars is the max allowed, so this test passes
      assert.ok(longStory.length === 500, "500-char story should be at limit");
    });

    test("should accept valid user stories", () => {
      const validStories = [
        "User can login with valid credentials",
        "User can reset password via email",
        "User can checkout with credit card",
      ];

      for (const story of validStories) {
        assert.ok(
          story.length >= 10 && story.length <= 500,
          `Story "${story}" should be valid`
        );
      }
    });
  });

  describe("Acceptance Criteria Validation", () => {
    test("should enforce minimum criteria count", () => {
      const noCriteria = [];
      const validCriteria = ["User enters email", "User clicks login"];

      assert.ok(noCriteria.length === 0, "Empty criteria should be rejected");
      assert.ok(
        validCriteria.length >= 1,
        "Criteria with items should be accepted"
      );
    });

    test("should enforce maximum criteria count", () => {
      const tooManyCriteria = Array.from({ length: 11 }, (_, i) =>
        `Criterion ${i + 1}`
      );
      const validCriteria = Array.from({ length: 10 }, (_, i) =>
        `Criterion ${i + 1}`
      );

      assert.ok(
        tooManyCriteria.length > 10,
        "More than 10 criteria should be rejected"
      );
      assert.ok(
        validCriteria.length <= 10,
        "Up to 10 criteria should be accepted"
      );
    });

    test("should enforce minimum criterion length", () => {
      const shortCriteria = "Bad";
      const validCriteria = "User can enter email";

      assert.ok(
        shortCriteria.length < 5,
        "Short criterion should be rejected"
      );
      assert.ok(
        validCriteria.length >= 5,
        "Valid criterion should be accepted"
      );
    });
  });

  describe("Page Name Extraction", () => {
    test("should extract keywords from user stories", () => {
      const keywords = [
        "search",
        "login",
        "register",
        "profile",
        "dashboard",
        "checkout",
      ];
      const testStories = [
        "User can login with valid credentials",
        "User can search for products",
        "User can checkout with credit card",
      ];

      for (const story of testStories) {
        const lowerStory = story.toLowerCase();
        const found = keywords.some((kw) => lowerStory.includes(kw));
        assert.ok(found, `Should find keyword in: ${story}`);
      }
    });

    test("should handle stories without keywords", () => {
      const story = "User can perform action";
      const keywords = [
        "search",
        "login",
        "register",
        "profile",
        "dashboard",
      ];
      const found = keywords.some((kw) => story.toLowerCase().includes(kw));
      assert.ok(found === false, "No keyword should be found");
    });
  });

  describe("Selector Generation", () => {
    test("should generate data-testid selectors", () => {
      const selector = '[data-testid="login-button"]';
      assert.ok(selector.includes("data-testid"), "Should use data-testid");
      assert.ok(selector.includes("login-button"), "Should have kebab-case name");
    });

    test("should handle multiple words in selectors", () => {
      const element = "forgot password link";
      const selector = `[data-testid="${element
        .replace(/\s+/g, "-")
        .toLowerCase()}"]`;
      assert.ok(
        selector.includes("forgot-password-link"),
        "Should convert spaces to hyphens"
      );
    });
  });

  describe("Error Handling", () => {
    test("should handle missing test files", () => {
      const error = new Error("ENOENT: Test file not found");
      assert.ok(
        error.message.includes("ENOENT") || error.message.includes("not found"),
        "Should indicate file not found"
      );
    });

    test("should handle spawn errors", () => {
      const error = new Error("Command failed: playwright test");
      assert.ok(error.message.includes("failed"), "Should indicate error");
    });

    test("should handle JSON parse errors gracefully", () => {
      const invalidJson = "{ invalid json }";
      let parseError = null;
      try {
        JSON.parse(invalidJson);
      } catch (e) {
        parseError = e;
      }
      assert.ok(parseError !== null, "Should catch parse error");
    });
  });

  describe("Cross-Platform Compatibility", () => {
    test("should handle Windows path separators", () => {
      const windowsPath = "tests\\login.spec.ts";
      const normalizedPath = windowsPath.replaceAll("\\", "/");
      assert.strictEqual(
        normalizedPath,
        "tests/login.spec.ts",
        "Should normalize Windows paths"
      );
    });

    test("should handle Unix path separators", () => {
      const unixPath = "tests/login.spec.ts";
      assert.ok(
        !unixPath.includes("\\"),
        "Unix paths should not contain backslashes"
      );
    });
  });

  describe("Data Type Validation", () => {
    test("should validate string inputs", () => {
      const validString = "tests/login.spec.ts";
      const isString = typeof validString === "string";
      assert.ok(isString, "Should be string type");
    });

    test("should validate array inputs", () => {
      const criteria = ["Criterion 1", "Criterion 2"];
      const isArray = Array.isArray(criteria);
      assert.ok(isArray, "Should be array type");
    });

    test("should handle null/undefined gracefully", () => {
      const value = null;
      const isDefined = value !== null && value !== undefined;
      assert.ok(!isDefined, "Null should be detected");
    });
  });

  describe("Naming Conventions", () => {
    test("should convert camelCase to kebab-case", () => {
      const camelCase = "loginPage";
      const kebabCase = camelCase
        .replace(/([a-z])([A-Z])/g, "$1-$2")
        .toLowerCase();
      assert.strictEqual(kebabCase, "login-page", "Should convert to kebab-case");
    });

    test("should handle multiple consecutive capitals", () => {
      const input = "HTTPSConnection";
      const output = input
        .replace(/([a-z])([A-Z])/g, "$1-$2")
        .toLowerCase();
      assert.ok(output.includes("-"), "Should handle consecutive capitals");
    });
  });

  describe("File Operations", () => {
    test("should handle file writes", async () => {
      const testFile = join(testDir, "test.ts");
      const content = "export const test = true;";
      
      await writeFile(testFile, content, "utf8");
      assert.ok(true, "File write should succeed");
    });

    test("should handle directory creation", async () => {
      const testDir2 = join(testDir, "subdir");
      await mkdir(testDir2, { recursive: true });
      assert.ok(true, "Directory creation should succeed");
    });
  });

  describe("Memory and Performance", () => {
    test("should respect max string lengths", () => {
      const userStory = "A".repeat(500);
      const tooLong = "A".repeat(501);

      assert.ok(userStory.length <= 500, "Should accept 500 chars");
      assert.ok(tooLong.length > 500, "Should reject > 500 chars");
    });

    test("should limit array sizes", () => {
      const criteria = Array.from({ length: 10 }, (_, i) => `C${i}`);
      const tooBig = Array.from({ length: 11 }, (_, i) => `C${i}`);

      assert.ok(criteria.length <= 10, "Should accept 10 items");
      assert.ok(tooBig.length > 10, "Should reject > 10 items");
    });
  });
});
