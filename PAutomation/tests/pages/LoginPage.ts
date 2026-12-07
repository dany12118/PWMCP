import { Page } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * Login Page - Handles login functionality
 */
export class LoginPage extends BasePage {
  // Selectors
  private readonly USERNAME_INPUT = '[data-testid="username-input"]';
  private readonly PASSWORD_INPUT = '[data-testid="password-input"]';
  private readonly LOGIN_BUTTON = '[data-testid="login-button"]';
  private readonly ERROR_MESSAGE = '[data-testid="error-message"]';
  private readonly FORGOT_PASSWORD_LINK = 'a:has-text("Forgot Password?")';
  private readonly SIGNUP_LINK = 'a:has-text("Sign Up")';
  private readonly REMEMBER_ME_CHECKBOX = '[data-testid="remember-me"]';

  constructor(page: Page) {
    super(page);
  }

  async navigateToLogin() {
    await this.goto('/login');
  }

  async login(username: string, password: string) {
    await this.fillInput(this.USERNAME_INPUT, username);
    await this.fillInput(this.PASSWORD_INPUT, password);
    await this.click(this.LOGIN_BUTTON);
  }

  async loginWithRememberMe(username: string, password: string) {
    await this.fillInput(this.USERNAME_INPUT, username);
    await this.fillInput(this.PASSWORD_INPUT, password);
    await this.click(this.REMEMBER_ME_CHECKBOX);
    await this.click(this.LOGIN_BUTTON);
  }

  async getErrorMessage(): Promise<string | null> {
    return await this.getText(this.ERROR_MESSAGE);
  }

  async isErrorMessageVisible(): Promise<boolean> {
    return await this.isVisible(this.ERROR_MESSAGE);
  }

  async clickForgotPassword() {
    await this.click(this.FORGOT_PASSWORD_LINK);
  }

  async clickSignUp() {
    await this.click(this.SIGNUP_LINK);
  }

  async isLoginButtonEnabled(): Promise<boolean> {
    return await this.page.locator(this.LOGIN_BUTTON).isEnabled();
  }

  async clearUsernameField() {
    await this.page.locator(this.USERNAME_INPUT).clear();
  }

  async clearPasswordField() {
    await this.page.locator(this.PASSWORD_INPUT).clear();
  }
}
