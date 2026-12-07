import { Page } from '@playwright/test';

/**
 * Utility functions for test automation
 */
export class TestUtils {
  /**
   * Wait for element and get text
   */
  static async getTextSafe(page: Page, selector: string, timeout: number = 5000): Promise<string | null> {
    try {
      await page.locator(selector).waitFor({ timeout });
      return await page.locator(selector).textContent();
    } catch (error) {
      console.error(`Failed to get text for selector: ${selector}`);
      return null;
    }
  }

  /**
   * Check if element exists and is visible
   */
  static async isElementVisible(page: Page, selector: string): Promise<boolean> {
    try {
      return await page.locator(selector).isVisible();
    } catch (error) {
      return false;
    }
  }

  /**
   * Click element with retry logic
   */
  static async clickWithRetry(page: Page, selector: string, maxRetries: number = 3): Promise<boolean> {
    for (let i = 0; i < maxRetries; i++) {
      try {
        await page.locator(selector).click({ timeout: 3000 });
        return true;
      } catch (error) {
        if (i === maxRetries - 1) {
          throw error;
        }
        await page.waitForTimeout(500);
      }
    }
    return false;
  }

  /**
   * Fill input with clear first
   */
  static async fillInputSafe(page: Page, selector: string, text: string): Promise<void> {
    const locator = page.locator(selector);
    await locator.clear();
    await locator.fill(text);
  }

  /**
   * Wait for navigation
   */
  static async waitForNavigation(page: Page, action: () => Promise<void>, timeout: number = 30000): Promise<void> {
    const navigationPromise = page.waitForNavigation({ timeout });
    await action();
    await navigationPromise;
  }

  /**
   * Get all text from multiple elements
   */
  static async getAllText(page: Page, selector: string): Promise<string[]> {
    return await page.locator(selector).allTextContents();
  }

  /**
   * Check if element has specific class
   */
  static async hasClass(page: Page, selector: string, className: string): Promise<boolean> {
    const classes = await page.locator(selector).getAttribute('class');
    return classes ? classes.includes(className) : false;
  }

  /**
   * Wait for specific time
   */
  static async delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Screenshot with timestamp
   */
  static async takeScreenshot(page: Page, name: string): Promise<string> {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const filename = `screenshots/${name}-${timestamp}.png`;
    await page.screenshot({ path: filename });
    return filename;
  }

  /**
   * Get page source code
   */
  static async getPageSource(page: Page): Promise<string> {
    return await page.content();
  }

  /**
   * Execute JavaScript in page context
   */
  static async executeScript(page: Page, script: string): Promise<unknown> {
    return await page.evaluate(script);
  }

  /**
   * Get cookies from page
   */
  static async getCookies(page: Page): Promise<string> {
    const cookies = await page.context().cookies();
    return JSON.stringify(cookies, null, 2);
  }

  /**
   * Clear local storage
   */
  static async clearLocalStorage(page: Page): Promise<void> {
    await page.evaluate(() => {
      localStorage.clear();
    });
  }

  /**
   * Get local storage value
   */
  static async getLocalStorageValue(page: Page, key: string): Promise<string | null> {
    return await page.evaluate((k) => localStorage.getItem(k), key);
  }

  /**
   * Wait for element and scroll into view
   */
  static async scrollToElement(page: Page, selector: string): Promise<void> {
    const element = page.locator(selector);
    await element.scrollIntoViewIfNeeded();
  }

  /**
   * Hover over element
   */
  static async hover(page: Page, selector: string): Promise<void> {
    await page.locator(selector).hover();
  }

  /**
   * Check if URL contains text
   */
  static async urlContains(page: Page, text: string): Promise<boolean> {
    return page.url().includes(text);
  }

  /**
   * Wait for element count
   */
  static async waitForElementCount(page: Page, selector: string, count: number, timeout: number = 5000): Promise<boolean> {
    try {
      await page.locator(selector).count({ timeout });
      const actualCount = await page.locator(selector).count();
      return actualCount === count;
    } catch (error) {
      return false;
    }
  }
}
