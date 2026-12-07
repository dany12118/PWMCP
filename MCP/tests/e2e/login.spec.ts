import { test, expect, Page } from "@playwright/test";
import { LoginPage } from "./pages/login.page";

test.describe("User can login with valid credentials", () => {
  test("login - Criterion 1: User can enter email", async ({ page }) => {
    const login = new LoginPage(page);
    
    // TODO: Implement test based on acceptance criteria:
    // User can enter email
    
    // Example:
    // await page.goto("https://example.com");
    // await login.interact with page
    // await expect(something).toBeVisible();
  });

  test("login - Criterion 2: User can enter password", async ({ page }) => {
    const login = new LoginPage(page);
    
    // TODO: Implement test based on acceptance criteria:
    // User can enter password
    
    // Example:
    // await page.goto("https://example.com");
    // await login.interact with page
    // await expect(something).toBeVisible();
  });

  test("login - Criterion 3: User can click login", async ({ page }) => {
    const login = new LoginPage(page);
    
    // TODO: Implement test based on acceptance criteria:
    // User can click login
    
    // Example:
    // await page.goto("https://example.com");
    // await login.interact with page
    // await expect(something).toBeVisible();
  });
});
