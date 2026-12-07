import { test as base } from '@playwright/test';
import type { Page } from '@playwright/test';
import testData from '../data/testData.json';

/**
 * Custom fixtures for Playwright tests
 */
type TestDataProvider = {
  getValidUser: () => (typeof testData.validUsers)[number];
  getInvalidUser: () => (typeof testData.invalidUsers)[number];
  getRandomProduct: () => (typeof testData.products)[number];
  getAllProducts: () => typeof testData.products;
  getShippingAddress: () => (typeof testData.shippingAddresses)[number];
  getAllShippingAddresses: () => typeof testData.shippingAddresses;
};

export const test = base.extend<{
  authenticatedPage: Page;
  pageWithCart: Page;
  testDataProvider: TestDataProvider;
  mockedApi: Page;
}>({
  /**
   * Fixture: Authenticated page (pre-logged-in user)
   */
  authenticatedPage: async ({ page }, use) => {
    // Setup: Add authentication token and user data to localStorage
    await page.addInitScript(() => {
      localStorage.setItem('authToken', 'mock-jwt-token-' + Date.now());
      localStorage.setItem('user', JSON.stringify({
        id: 1,
        name: 'Test User',
        email: 'testuser@example.com',
        role: 'user',
      }));
    });

    // Navigate to authenticated area
    await page.goto('/dashboard');

    // Use the page in test
    await use(page);

    // Teardown: Clear authentication
    await page.evaluate(() => {
      localStorage.removeItem('authToken');
      localStorage.removeItem('user');
    });
  },

  /**
   * Fixture: Page with mock cart
   */
  pageWithCart: async ({ page }, use) => {
    // Setup: Add mock cart items
    await page.addInitScript(() => {
      const cartItems = [
        { id: 1, name: 'Laptop', price: 999.99, quantity: 1, category: 'Electronics' },
        { id: 2, name: 'Mouse', price: 29.99, quantity: 2, category: 'Electronics' },
        { id: 3, name: 'USB Cable', price: 9.99, quantity: 1, category: 'Accessories' },
      ];
      localStorage.setItem('cart', JSON.stringify(cartItems));
      localStorage.setItem('cartTotal', '1069.95');
    });

    await use(page);

    // Teardown
    await page.evaluate(() => {
      localStorage.removeItem('cart');
      localStorage.removeItem('cartTotal');
    });
  },

  /**
   * Fixture: Test data provider
   */
  testDataProvider: async ({}, use) => {
    const provider = {
      getValidUser: () => testData.validUsers[0],
      getInvalidUser: () => testData.invalidUsers[0],
      getRandomProduct: () => testData.products[Math.floor(Math.random() * testData.products.length)],
      getAllProducts: () => testData.products,
      getShippingAddress: () => testData.shippingAddresses[0],
      getAllShippingAddresses: () => testData.shippingAddresses,
    };

    await use(provider);
  },

  /**
   * Fixture: Mock API responses
   */
  mockedApi: async ({ page }, use) => {
    // Setup: Mock API responses
    await page.route('**/api/products', (route) => {
      route.abort();
      // In real scenario, would return mock data
    });

    await page.route('**/api/users/**', (route) => {
      if (route.request().method() === 'GET') {
        route.abort();
      } else {
        route.abort();
      }
    });

    await use(page);

    // Teardown: Reset routes
    await page.unroute('**/api/**');
  },
});

export { expect } from '@playwright/test';
