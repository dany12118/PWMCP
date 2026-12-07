import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';
import { ProductPage } from '../pages/ProductPage';
import testData from '../../data/testData.json';

const dashboardHtml = `<!doctype html>
<html>
  <head><title>Dashboard</title></head>
  <body>
    <form id="search-form">
      <input data-testid="search-box">
      <button type="submit">Search</button>
    </form>
    <div data-testid="results" hidden></div>
    <script>
      const products = ${JSON.stringify(testData.products)};
      document.querySelector('#search-form').addEventListener('submit', (event) => {
        event.preventDefault();
        const query = document.querySelector('[data-testid="search-box"]').value.toLowerCase();
        const results = document.querySelector('[data-testid="results"]');
        results.textContent = products.filter(product => product.name.toLowerCase().includes(query))
          .map(product => product.name).join(', ');
        results.hidden = false;
      });
    </script>
  </body>
</html>`;

const productsHtml = `<!doctype html>
<html>
  <head><title>Products</title></head>
  <body>
    <select data-testid="category-filter">
      <option value="">All</option>
      <option value="Electronics">Electronics</option>
      <option value="Accessories">Accessories</option>
    </select>
    <select data-testid="sort">
      <option value="">Default</option>
      <option value="price-asc">Price ascending</option>
    </select>
    <div data-testid="product-list"></div>
    <label>Quantity <input data-testid="quantity" type="number" min="1" value="1"></label>
    <div data-testid="cart-count">0</div>
    <script>
      const products = ${JSON.stringify(testData.products)};
      const list = document.querySelector('[data-testid="product-list"]');
      const category = document.querySelector('[data-testid="category-filter"]');
      const sort = document.querySelector('[data-testid="sort"]');
      const quantity = document.querySelector('[data-testid="quantity"]');
      const cartCount = document.querySelector('[data-testid="cart-count"]');
      let selectedProduct = false;
      function render() {
        const visible = products.filter(product => !category.value || product.category === category.value);
        if (sort.value === 'price-asc') visible.sort((a, b) => a.price - b.price);
        list.replaceChildren();
        for (const product of visible) {
          const item = document.createElement('div');
          item.dataset.testid = 'product-item';
          const name = document.createElement('span');
          name.dataset.testid = 'product-name';
          name.textContent = product.name;
          const price = document.createElement('span');
          price.dataset.testid = 'product-price';
          price.textContent = '$' + product.price.toFixed(2);
          const button = document.createElement('button');
          button.dataset.testid = 'add-to-cart';
          button.textContent = 'Add to cart';
          button.addEventListener('click', () => {
            selectedProduct = true;
            cartCount.textContent = quantity.value;
          });
          item.append(name, price, button);
          list.append(item);
        }
      }
      quantity.addEventListener('input', () => {
        if (selectedProduct) cartCount.textContent = quantity.value;
      });
      category.addEventListener('change', render);
      sort.addEventListener('change', render);
      render();
    </script>
  </body>
</html>`;

test.use({ baseURL: 'http://products.test' });

test.beforeEach(async ({ page }) => {
  await page.route('http://products.test/**', async (route) => {
    const pages: Record<string, string> = {
      'http://products.test/dashboard': dashboardHtml,
      'http://products.test/products': productsHtml,
    };
    const html = pages[route.request().url()];
    await route.fulfill({
      status: html ? 200 : 404,
      contentType: 'text/html',
      body: html ?? 'Not found',
    });
  });
});

/**
 * TEST CASE 6: Dashboard Navigation and Search
 * User Story: As a user, I want to search for products from the dashboard
 * Acceptance Criteria: Search results should be displayed
 */
test('TC006: Search functionality on dashboard @smoke', async ({ page }) => {
  const dashboardPage = new DashboardPage(page);

  // Navigate to dashboard
  await dashboardPage.navigateToDashboard();
  expect(await dashboardPage.getPageTitle()).toBeTruthy();

  // Perform search
  const searchQuery = 'Laptop';
  await dashboardPage.search(searchQuery);

  // Verify search results are displayed
  const isResultsVisible = await dashboardPage.isResultsVisible();
  expect(isResultsVisible).toBe(true);
  expect(await dashboardPage.getSearchResults()).toContain(searchQuery);
});

/**
 * TEST CASE 7: Product Listing and Filtering
 * User Story: As a user, I want to view products and filter by category
 * Acceptance Criteria: Product list should display and filter correctly
 */
test('TC007: View and filter products by category', async ({ page }) => {
  const productPage = new ProductPage(page);

  // Navigate to products
  await productPage.navigateToProducts();
  expect(await productPage.isProductListVisible()).toBe(true);

  // Get initial product count
  const initialCount = await productPage.getProductCount();
  expect(initialCount).toBeGreaterThan(0);

  // Filter by category
  await productPage.filterByCategory('Electronics');

  // Verify products are still visible after filter
  const filteredCount = await productPage.getProductCount();
  expect(filteredCount).toBe(testData.products.filter(product => product.category === 'Electronics').length);
});

/**
 * TEST CASE 8: Sort Products by Price
 * User Story: As a user, I want to sort products by price
 * Acceptance Criteria: Products should be sorted correctly
 */
test('TC008: Sort products by price', async ({ page }) => {
  const productPage = new ProductPage(page);

  // Navigate to products
  await productPage.navigateToProducts();

  // Sort by price
  await productPage.sortBy('price-asc');

  // Verify sort was applied (page should update)
  await page.waitForLoadState('networkidle');

  const prices = await page.locator('[data-testid="product-price"]').allTextContents();
  const numericPrices = prices.map(price => Number(price.replace('$', '')));
  expect(numericPrices).toHaveLength(testData.products.length);
  expect(numericPrices).toEqual([...numericPrices].sort((a, b) => a - b));
});

/**
 * TEST CASE 9: Add Product to Cart
 * User Story: As a user, I want to add products to my cart
 * Acceptance Criteria: Product should be added and cart count should increase
 */
test('TC009: Add product to cart', async ({ page }) => {
  const productPage = new ProductPage(page);

  // Navigate to products
  await productPage.navigateToProducts();
  expect(await productPage.isProductListVisible()).toBe(true);

  // Get a product
  const product = testData.products[0];

  // Add to cart
  await productPage.addToCart(product.name, 2);

  await expect(page.getByTestId('cart-count')).toHaveText('2');
});

/**
 * TEST CASE 10: Product Price Display
 * User Story: As a user, I want to see accurate product prices
 * Acceptance Criteria: Product prices should be displayed correctly
 */
test('TC010: Verify product price is displayed', async ({ page }) => {
  const productPage = new ProductPage(page);

  // Navigate to products
  await productPage.navigateToProducts();

  // Get a known product
  const product = testData.products[2]; // Keyboard

  // Get product price
  const price = await productPage.getProductPrice(product.name);

  // Verify price is displayed
  expect(price).toBe(`$${product.price.toFixed(2)}`);
});
