import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Dashboard Page - Main application dashboard
 */
export class DashboardPage extends BasePage {
  private readonly DASHBOARD_TITLE = '[data-testid="dashboard-title"]';
  private readonly USER_PROFILE_BUTTON = '[data-testid="user-profile-btn"]';
  private readonly LOGOUT_BUTTON = '[data-testid="logout-btn"]';
  private readonly SEARCH_BOX = '[data-testid="search-box"]';
  private readonly RESULTS_CONTAINER = '[data-testid="results"]';
  private readonly FILTER_BUTTON = '[data-testid="filter-btn"]';
  private readonly RESULTS_COUNT = '[data-testid="results-count"]';

  constructor(page: Page) {
    super(page);
  }

  async navigateToDashboard() {
    await this.goto('/dashboard');
  }

  async getDashboardTitle(): Promise<string | null> {
    return await this.getText(this.DASHBOARD_TITLE);
  }

  async isUserLoggedIn(): Promise<boolean> {
    return await this.isVisible(this.USER_PROFILE_BUTTON);
  }

  async clickUserProfile() {
    await this.click(this.USER_PROFILE_BUTTON);
  }

  async logout() {
    await this.click(this.USER_PROFILE_BUTTON);
    await this.click(this.LOGOUT_BUTTON);
  }

  async search(query: string) {
    await this.fillInput(this.SEARCH_BOX, query);
    await this.page.keyboard.press('Enter');
  }

  async getSearchResults() {
    await this.waitForElement(this.RESULTS_CONTAINER);
    return await this.getText(this.RESULTS_CONTAINER);
  }

  async getResultsCount(): Promise<string | null> {
    return await this.getText(this.RESULTS_COUNT);
  }

  async applyFilter(filterName: string) {
    await this.click(this.FILTER_BUTTON);
    await this.clickByText(filterName);
  }

  async isResultsVisible(): Promise<boolean> {
    return await this.isVisible(this.RESULTS_CONTAINER);
  }

  async clearSearch() {
    await this.page.locator(this.SEARCH_BOX).clear();
  }
}
