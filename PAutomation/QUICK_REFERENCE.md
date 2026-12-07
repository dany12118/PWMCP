# PAutomation Framework - Quick Reference Card

## 🎯 10 Test Cases at a Glance

### Authentication Tests (TC001-TC005)
```
TC001: Valid Login              → Successful login redirects to dashboard
TC002: Invalid Login            → Wrong password shows error message
TC003: Remember Me              → User stays logged in after refresh
TC004: Empty Validation         → Login button disabled with empty fields
TC005: Forgot Password Link     → Clicking link navigates to recovery page
```

### Product Management Tests (TC006-TC010)
```
TC006: Dashboard Search         → Search query returns filtered results
TC007: Category Filter          → Filtering by category updates product list
TC008: Price Sort               → Sorting changes product order
TC009: Add to Cart              → Product added with correct quantity
TC010: Price Display            → Product prices displayed correctly
```

---

## 🚀 Quick Commands

| Command | Purpose |
|---------|---------|
| `npm install` | Install dependencies |
| `npm run build` | Build TypeScript |
| `npm test` | Run all tests |
| `npx playwright test tests/e2e/01-login.spec.ts` | Run login tests |
| `npx playwright test -g "TC001"` | Run specific test |
| `npm run test:debug` | Debug mode |
| `npm run test:headed` | See browser |
| `npm run test:report` | View report |

---

## 📂 File Structure Overview

```
PAutomation/
├── package.json                 ← Start here for dependencies
├── tsconfig.json
├── tests/
│   ├── e2e/
│   │   ├── 01-login.spec.ts     ← 5 login tests
│   │   ├── 02-products.spec.ts  ← 5 product tests
│   │   └── 03-cart-checkout.spec.ts ← 5 bonus tests
│   └── pages/
│       ├── BasePage.ts
│       ├── LoginPage.ts
│       ├── DashboardPage.ts
│       ├── ProductPage.ts
│       ├── CartPage.ts
│       └── CheckoutPage.ts
├── data/
│   └── testData.json
├── config/
│   └── playwright.config.ts
├── fixtures/
│   └── fixtures.ts
├── src/
│   └── utils/TestUtils.ts
└── README.md / INDEX.md / MCP_INTEGRATION.md
```

---

## 📖 Page Objects Quick Reference

### BasePage (Base Class)
```typescript
// Navigation
await page.goto('/url')
await page.reloadPage()
await page.goBack()

// Interactions
await page.fillInput(selector, text)
await page.click(selector)
await page.selectDropdown(selector, value)
await page.hover(selector)
await page.scrollToElement(selector)

// Assertions
await page.isVisible(selector)
await page.isHidden(selector)
await page.getText(selector)
await page.getAttribute(selector, 'attr')
await page.hasClass(selector, 'className')
```

### LoginPage
```typescript
await loginPage.navigateToLogin()
await loginPage.login(username, password)
await loginPage.loginWithRememberMe(username, password)
await loginPage.getErrorMessage()
await loginPage.isErrorMessageVisible()
await loginPage.clickForgotPassword()
await loginPage.clickSignUp()
await loginPage.isLoginButtonEnabled()
```

### ProductPage
```typescript
await productPage.navigateToProducts()
await productPage.getProductCount()
await productPage.addToCart(productName, quantity)
await productPage.sortBy(sortOption)
await productPage.filterByCategory(category)
await productPage.getProductPrice(productName)
await productPage.getFirstProductName()
```

### CartPage
```typescript
await cartPage.navigateToCart()
await cartPage.getCartItemCount()
await cartPage.removeItemFromCart(itemName)
await cartPage.updateItemQuantity(itemName, quantity)
await cartPage.getTotalPrice()
await cartPage.isCartEmpty()
await cartPage.clickCheckout()
await cartPage.clearCart()
```

### CheckoutPage
```typescript
await checkoutPage.navigateToCheckout()
await checkoutPage.fillShippingInfo(shippingData)
await checkoutPage.selectPaymentMethod(method)
await checkoutPage.fillCardDetails(card, expiry, cvv)
await checkoutPage.placeOrder()
await checkoutPage.isOrderConfirmed()
await checkoutPage.getOrderConfirmationMessage()
```

---

## 🔧 Utility Functions

```typescript
import { TestUtils } from '../src/utils/TestUtils';

// Click with retry
await TestUtils.clickWithRetry(page, selector)

// Fill safely (clear first)
await TestUtils.fillInputSafe(page, selector, value)

// Wait for navigation
await TestUtils.waitForNavigation(page, async () => { ... })

// Get all text from elements
await TestUtils.getAllText(page, selector)

// Take screenshot
await TestUtils.takeScreenshot(page, 'name')

// LocalStorage operations
await TestUtils.getLocalStorageValue(page, 'key')
await TestUtils.clearLocalStorage(page)

// Wait for element count
await TestUtils.waitForElementCount(page, selector, count)

// And 12+ more utilities...
```

---

## 🎁 Custom Fixtures

```typescript
// In test file
test('My test', async ({ authenticatedPage, testDataProvider }) => {
  // authenticatedPage = Pre-logged-in user
  // testDataProvider = Easy access to test data
  
  const user = testDataProvider.getValidUser()
  const product = testDataProvider.getRandomProduct()
})
```

---

## 📊 Test Data Structure

```json
{
  "validUsers": [
    { "username": "...", "password": "...", "name": "..." }
  ],
  "invalidUsers": [
    { "username": "...", "password": "...", "errorMessage": "..." }
  ],
  "products": [
    { "id": 1, "name": "...", "price": 99.99, "category": "...", "stock": 10 }
  ],
  "shippingAddresses": [
    { "firstName": "...", "lastName": "...", "email": "...", ... }
  ]
}
```

**Access in tests:**
```typescript
import testData from '../../data/testData.json';
const user = testData.validUsers[0];
const product = testData.products[0];
```

---

## 🔗 MCP Integration Commands

### Via Copilot
```
"Run all PAutomation tests"
↓ Calls: run_test tool
↓ Executes: npx playwright test tests/e2e/

"Run TC001 login test"
↓ Calls: run_test tool
↓ Executes: npx playwright test -g "TC001"

"Why did TC007 fail?"
↓ Calls: analyze_failure tool
↓ Returns: Root cause analysis

"Create test for user profile"
↓ Calls: generate_test tool
↓ Creates: New test file
```

### Direct Commands
```bash
# All tests
npx playwright test tests/e2e/

# Specific file
npx playwright test tests/e2e/01-login.spec.ts

# Specific test
npx playwright test -g "TC001"

# Specific test with filter
npx playwright test -g "TC00[1-5]"

# Debug
npx playwright test --debug

# Headed (see browser)
npx playwright test --headed

# Multiple browsers
npx playwright test --project=chromium --project=firefox

# Verbose output
npx playwright test --reporter=verbose
```

---

## ✅ Setup Verification Checklist

```bash
# 1. Navigate to folder
cd C:\Users\dmetri\VSCode\PMCP\PAutomation

# 2. Install dependencies
npm install
# ✓ package.json installed, node_modules created

# 3. Build TypeScript
npm run build
# ✓ TypeScript compiled to dist/

# 4. Verify single test
npx playwright test tests/e2e/01-login.spec.ts -g "TC001"
# ✓ Test should run successfully

# 5. Run full suite
npm test
# ✓ 10 test cases should run

# 6. Check MCP server
cd ../MCP && npm start
# ✓ MCP server should start
```

---

## 🎯 Common Test Patterns

### Login and Assert
```typescript
test('Login and verify dashboard', async ({ page }) => {
  const loginPage = new LoginPage(page);
  await loginPage.navigateToLogin();
  await loginPage.login('user@example.com', 'password');
  await page.waitForURL('**/dashboard');
  expect(page.url()).toContain('/dashboard');
});
```

### Add to Cart Flow
```typescript
test('Add product to cart', async ({ page }) => {
  const productPage = new ProductPage(page);
  await productPage.navigateToProducts();
  await productPage.addToCart('Laptop', 1);
  expect(await productPage.isProductListVisible()).toBe(true);
});
```

### Filter and Verify
```typescript
test('Filter by category', async ({ page }) => {
  const productPage = new ProductPage(page);
  await productPage.navigateToProducts();
  await productPage.filterByCategory('Electronics');
  expect(await productPage.getProductCount()).toBeGreaterThan(0);
});
```

---

## 📈 Reports & Artifacts

After running tests:

| Report | Location | View With |
|--------|----------|-----------|
| HTML Report | `reports/html/index.html` | Browser |
| JSON Results | `reports/json/results.json` | Text editor |
| JUnit XML | `reports/junit/results.xml` | CI/CD tools |
| Screenshots | `test-results/*.png` | Image viewer |
| Videos | `test-results/*.webm` | Video player |
| Traces | `test-results/*.zip` | Playwright Trace Viewer |

---

## 🚨 Troubleshooting Quick Fixes

| Issue | Fix |
|-------|-----|
| `npm install` fails | Update Node.js to 20.19.0+ |
| Tests not found | Verify: `dir tests\e2e\*.spec.ts` |
| Build error | Run: `npx tsc --version` |
| MCP not connecting | Restart: `cd ../MCP && npm start` |
| Tests timeout | Increase in `playwright.config.ts` |
| Selector not found | Check test data or website changes |
| Screenshot fails | Ensure `test-results/` directory exists |

---

## 🎓 Writing a New Test

```typescript
// 1. Import
import { test, expect } from '@playwright/test';
import { NewPage } from '../pages/NewPage';
import testData from '../../data/testData.json';

// 2. Write test with clear naming
test('TC011: Descriptive test name', async ({ page }) => {
  // 3. Instantiate Page Object
  const newPage = new NewPage(page);
  
  // 4. Perform actions
  await newPage.navigateToPage();
  await newPage.performAction();
  
  // 5. Assert results
  expect(await newPage.getResult()).toBe('expected');
});
```

---

## 📚 Documentation Index

| File | Purpose | Read For |
|------|---------|----------|
| README.md | Main guide | Framework overview |
| INDEX.md | Navigation | Quick links |
| SETUP_COMPLETE.md | Setup details | Verification |
| MCP_INTEGRATION.md | MCP guide | Copilot integration |
| This File | Quick ref | Cheat sheet |

---

## 🎉 You're All Set!

✅ 20 files created
✅ 10 test cases ready
✅ 6 page objects implemented
✅ 20+ utilities available
✅ 4 fixtures ready
✅ Full documentation included

**Next Step:**
```bash
cd C:\Users\dmetri\VSCode\PMCP\PAutomation
npm install
npm test
```

Then connect to MCP and run via Copilot!

---

*PAutomation Framework v1.0.0 - Quick Reference*
