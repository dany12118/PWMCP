
      import { test, expect } from "@playwright/test";
      test.use({ trace: "on", screenshot: "only-on-failure" });
      test("fails", async ({ page }) => {
        await page.setContent("<h1>Actual page</h1>");
        await expect(page.getByText("Missing text")).toBeVisible({ timeout: 500 });
      });
    