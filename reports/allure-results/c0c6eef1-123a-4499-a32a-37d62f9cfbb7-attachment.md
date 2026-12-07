# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: 02-products.spec.ts >> TC007: View and filter products by category
- Location: PAutomation\tests\e2e\02-products.spec.ts:38:1

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: true
Received: false
```

# Page snapshot

```yaml
- generic [active] [ref=e1]:
  - paragraph [ref=e7]: This domain is for use in documentation examples without needing permission. This is not a service; avoid relying on it for testing and monitoring purposes.
  - paragraph [ref=e8]: هذا النطاق مُخصص للاستخدام في أمثلة التوثيق دون الحاجة إلى إذن. هذه ليست خدمة، يُرجى تجنب الاعتماد عليها لأغراض الاختبار والمراقبة.
  - paragraph [ref=e9]: 该域名仅用于文档示例，无需获得许可。这并非一项服务，请勿将其用于测试和监控目的。
  - paragraph [ref=e10]: L’usage de ce domaine est réservé à des exemples de documentation, sans autorisation préalable. Il ne s’agit pas d’un service ; son utilisation à des fins de test ou de surveillance est à éviter.
  - paragraph [ref=e11]: Данный домен предназначен для использования в примерах документации без необходимости получения предварительного разрешения. Это не сервис; не рекомендуется его использование для тестирования и мониторинга.
  - paragraph [ref=e12]: Este dominio está destinado al uso en ejemplos de documentación sin necesidad de permiso. Esto no es un servicio; evitar utilizarlo para realizar pruebas o monitoreos.
  - link "Learn more" [ref=e13] [cursor=pointer]:
    - /url: https://iana.org/help/example-domains
```

# Test source

```ts
  1   | import { test, expect } from '@playwright/test';
  2   | import { DashboardPage } from '../pages/DashboardPage';
  3   | import { ProductPage } from '../pages/ProductPage';
  4   | import testData from '../../data/testData.json';
  5   | 
  6   | /**
  7   |  * TEST CASE 6: Dashboard Navigation and Search
  8   |  * User Story: As a user, I want to search for products from the dashboard
  9   |  * Acceptance Criteria: Search results should be displayed
  10  |  */
  11  | test('TC006: Search functionality on dashboard', async ({ page, context }) => {
  12  |   // Mock authenticated user - In real scenario, would login first
  13  |   await page.addInitScript(() => {
  14  |     (globalThis as any).localStorage.setItem('authToken', 'mock-token');
  15  |     (globalThis as any).localStorage.setItem('user', JSON.stringify({ name: 'Test User' }));
  16  |   });
  17  | 
  18  |   const dashboardPage = new DashboardPage(page);
  19  | 
  20  |   // Navigate to dashboard
  21  |   await dashboardPage.navigateToDashboard();
  22  |   expect(await dashboardPage.getPageTitle()).toBeTruthy();
  23  | 
  24  |   // Perform search
  25  |   const searchQuery = 'Laptop';
  26  |   await dashboardPage.search(searchQuery);
  27  | 
  28  |   // Verify search results are displayed
  29  |   const isResultsVisible = await dashboardPage.isResultsVisible();
  30  |   expect(isResultsVisible).toBe(true);
  31  | });
  32  | 
  33  | /**
  34  |  * TEST CASE 7: Product Listing and Filtering
  35  |  * User Story: As a user, I want to view products and filter by category
  36  |  * Acceptance Criteria: Product list should display and filter correctly
  37  |  */
  38  | test('TC007: View and filter products by category', async ({ page }) => {
  39  |   const productPage = new ProductPage(page);
  40  | 
  41  |   // Navigate to products
  42  |   await productPage.navigateToProducts();
> 43  |   expect(await productPage.isProductListVisible()).toBe(true);
      |                                                    ^ Error: expect(received).toBe(expected) // Object.is equality
  44  | 
  45  |   // Get initial product count
  46  |   const initialCount = await productPage.getProductCount();
  47  |   expect(initialCount).toBeGreaterThan(0);
  48  | 
  49  |   // Filter by category
  50  |   await productPage.filterByCategory('Electronics');
  51  | 
  52  |   // Verify products are still visible after filter
  53  |   const filteredCount = await productPage.getProductCount();
  54  |   expect(filteredCount).toBeGreaterThan(0);
  55  | });
  56  | 
  57  | /**
  58  |  * TEST CASE 8: Sort Products by Price
  59  |  * User Story: As a user, I want to sort products by price
  60  |  * Acceptance Criteria: Products should be sorted correctly
  61  |  */
  62  | test('TC008: Sort products by price', async ({ page }) => {
  63  |   const productPage = new ProductPage(page);
  64  | 
  65  |   // Navigate to products
  66  |   await productPage.navigateToProducts();
  67  | 
  68  |   // Get first product before sort
  69  |   const firstProductBefore = await productPage.getFirstProductName();
  70  | 
  71  |   // Sort by price
  72  |   await productPage.sortBy('price-asc');
  73  | 
  74  |   // Verify sort was applied (page should update)
  75  |   await page.waitForLoadState('networkidle');
  76  | 
  77  |   // Get first product after sort
  78  |   const firstProductAfter = await productPage.getFirstProductName();
  79  | 
  80  |   // Products should be in different order (or same if only 1 product)
  81  |   const productCount = await productPage.getProductCount();
  82  |   if (productCount > 1) {
  83  |     // If more than 1 product, the order might have changed
  84  |     // In real app, we'd verify actual sorting
  85  |     expect(await productPage.isProductListVisible()).toBe(true);
  86  |   }
  87  | });
  88  | 
  89  | /**
  90  |  * TEST CASE 9: Add Product to Cart
  91  |  * User Story: As a user, I want to add products to my cart
  92  |  * Acceptance Criteria: Product should be added and cart count should increase
  93  |  */
  94  | test('TC009: Add product to cart', async ({ page }) => {
  95  |   const productPage = new ProductPage(page);
  96  | 
  97  |   // Navigate to products
  98  |   await productPage.navigateToProducts();
  99  |   expect(await productPage.isProductListVisible()).toBe(true);
  100 | 
  101 |   // Get a product
  102 |   const product = testData.products[0];
  103 | 
  104 |   // Add to cart
  105 |   await productPage.addToCart(product.name, 2);
  106 | 
  107 |   // Verify add to cart was triggered (product page should show feedback)
  108 |   // In real scenario, would verify cart updated
  109 |   expect(await productPage.isProductListVisible()).toBe(true);
  110 | });
  111 | 
  112 | /**
  113 |  * TEST CASE 10: Product Price Display
  114 |  * User Story: As a user, I want to see accurate product prices
  115 |  * Acceptance Criteria: Product prices should be displayed correctly
  116 |  */
  117 | test('TC010: Verify product price is displayed', async ({ page }) => {
  118 |   const productPage = new ProductPage(page);
  119 | 
  120 |   // Navigate to products
  121 |   await productPage.navigateToProducts();
  122 | 
  123 |   // Get a known product
  124 |   const product = testData.products[2]; // Keyboard
  125 | 
  126 |   // Get product price
  127 |   const price = await productPage.getProductPrice(product.name);
  128 | 
  129 |   // Verify price is displayed
  130 |   expect(price).toBeTruthy();
  131 |   // Verify price format (should contain number and $ sign)
  132 |   expect(price).toMatch(/\$|\d+/);
  133 | });
  134 | 
```