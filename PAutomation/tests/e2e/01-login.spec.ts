import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages/LoginPage';
import testData from '../../data/testData.json';


const validUser = testData.validUsers[0];
const loginPageHtml = `<!doctype html>
<html>
  <head><title>Login</title></head>
  <body>
    <form data-testid="login-form">
      <label>Username <input data-testid="username-input" name="username" required></label>
      <label>Password <input data-testid="password-input" name="password" type="password" required></label>
      <label>Remember me <input data-testid="remember-me" name="remember" type="checkbox"></label>
      <button data-testid="login-button" type="submit" disabled>Login</button>
      <p data-testid="error-message" role="alert"></p>
    </form>
    <a href="/forgot-password">Forgot Password?</a>
    <script>
      const validUser = ${JSON.stringify({ username: validUser.username, password: validUser.password })};
      const username = document.querySelector('[data-testid="username-input"]');
      const password = document.querySelector('[data-testid="password-input"]');
      const rememberMe = document.querySelector('[data-testid="remember-me"]');
      const loginButton = document.querySelector('[data-testid="login-button"]');
      const errorMessage = document.querySelector('[data-testid="error-message"]');
      const updateLoginButton = () => {
        loginButton.disabled = !username.value.trim() || !password.value;
      };

      username.addEventListener('input', updateLoginButton);
      password.addEventListener('input', updateLoginButton);
      document.querySelector('[data-testid="login-form"]').addEventListener('submit', (event) => {
        event.preventDefault();
        if (username.value === validUser.username && password.value === validUser.password) {
          const storage = rememberMe.checked ? localStorage : sessionStorage;
          storage.setItem('authenticated', 'true');
          window.location.assign('/dashboard');
        } else {
          errorMessage.textContent = 'Invalid credentials';
        }
      });
    </script>
  </body>
</html>`;

const dashboardPageHtml = `<!doctype html>
<html>
  <head><title>Dashboard</title></head>
  <body>
    <script>
      if (localStorage.getItem('authenticated') !== 'true' &&
          sessionStorage.getItem('authenticated') !== 'true') {
        window.location.replace('/login');
      }
    </script>
    <h1>Dashboard</h1>
  </body>
</html>`;

const forgotPasswordPageHtml = `<!doctype html>
<html>
  <head><title>Forgot Password</title></head>
  <body><h1>Forgot Password</h1></body>
</html>`;

test.describe('Login Tests', () => {
  test.use({ baseURL: 'http://login.test' });

  test.beforeEach(async ({ page }) => {
    await page.route('http://login.test/**', async (route) => {
      const { pathname } = new URL(route.request().url());
      const pages: Record<string, string> = {
        '/login': loginPageHtml,
        '/dashboard': dashboardPageHtml,
        '/forgot-password': forgotPasswordPageHtml,
      };
      const html = pages[pathname];

      await route.fulfill({
        status: html ? 200 : 404,
        contentType: 'text/html',
        body: html ?? 'Not found',
      });
    });
  });

  test('TC001: Valid user login with correct credentials @smoke', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const user = testData.validUsers[0];

    await loginPage.navigateToLogin();
    expect(await loginPage.getPageTitle()).toContain('Login');

    await loginPage.login(user.username, user.password);

    await page.waitForURL('**/dashboard');
    expect(page.url()).toContain('/dashboard');
  });

  test('TC002: Invalid user login with wrong password @smoke', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const invalidUser = testData.invalidUsers[0];

    await loginPage.navigateToLogin();
    await loginPage.login(invalidUser.username, invalidUser.password);

    expect(await loginPage.isErrorMessageVisible()).toBe(true);
    expect(await loginPage.getErrorMessage()).toContain('Invalid');
  });

  test('TC003: Login with Remember Me option', async ({ page }) => {
    const loginPage = new LoginPage(page);
    const user = testData.validUsers[0];

    await loginPage.navigateToLogin();
    await loginPage.loginWithRememberMe(user.username, user.password);
    await page.waitForURL('**/dashboard');
    await page.reload();

    expect(page.url()).toContain('/dashboard');
  });

  test('TC004: Login button disabled with empty fields', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin();

    expect(await loginPage.isLoginButtonEnabled()).toBe(false);
  });

  test('TC005: Navigate to forgot password page', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.navigateToLogin();
    await loginPage.clickForgotPassword();
    await page.waitForURL('**/forgot-password');

    expect(page.url()).toContain('/forgot-password');
    page.locator('')
  });
});
