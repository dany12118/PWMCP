import { Page, expect } from '@playwright/test';

/**
 * Base Page - Common functionality for all pages
 */
export class BasePage {
  constructor(protected page: Page) {}

  async goto(path: string = '/') {
    await this.page.goto(path);
  }

  async fillInput(selector: string, text: string) {
    await this.page.locator(selector).fill(text);
  }

  async click(selector: string) {
    await this.page.locator(selector).click();
  }

  async clickByText(text: string) {
    await this.page.locator(`button:has-text("${text}")`).click();
  }

  async getText(selector: string): Promise<string | null> {
    return await this.page.locator(selector).textContent();
  }

  async isVisible(selector: string): Promise<boolean> {
    return await this.page.locator(selector).isVisible();
  }

  async isHidden(selector: string): Promise<boolean> {
    return await this.page.locator(selector).isHidden();
  }

  async waitForElement(selector: string, timeout: number = 5000) {
    await this.page.locator(selector).waitFor({ timeout });
  }

  async selectDropdown(selector: string, value: string) {
    await this.page.locator(selector).selectOption(value);
  }

  async getElementCount(selector: string): Promise<number> {
    return await this.page.locator(selector).count();
  }

  async hasText(selector: string, text: string): Promise<boolean> {
    return await this.page.locator(selector).locator(`text=${text}`).isVisible();
  }

  async getAttribute(selector: string, attribute: string): Promise<string | null> {
    return await this.page.locator(selector).getAttribute(attribute);
  }

  async reload() {
    await this.page.reload();
  }

  async goBack() {
    await this.page.goBack();
  }

  async getCurrentUrl(): Promise<string> {
    return this.page.url();
  }

  async getPageTitle(): Promise<string> {
    return await this.page.title();
  }

  async closePopup(closeButtonSelector: string = 'button[aria-label="Close"]') {
    const isVisible = await this.isVisible(closeButtonSelector);
    if (isVisible) {
      await this.click(closeButtonSelector);
    }
  }

  async switchToFrame(frameSelector: string) {
    const frameLocator = this.page.frameLocator(frameSelector);
    return frameLocator;
  }

  async switchToTab(title: string) {
    const page = await this.page.context().waitForEvent('page');
    if (await page.title() === title) {
      return page;
    }
    throw new Error(`Tab with title "${title}" not found`);
  }

  async fillMultipleInputs(data: { [key: string]: string }) {
    for (const [selector, value] of Object.entries(data)) {
      await this.fillInput(selector, value);
    }
  }

  async clickMultiple(selectors: string[]) {
    for (const selector of selectors) {
      await this.click(selector);
    }
  }
}
