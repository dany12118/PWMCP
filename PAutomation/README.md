# Playwright Automation Framework

A comprehensive Playwright testing framework with **10 sample test cases** using the **Page Object Model** pattern, designed to integrate with the MCP server.

## 📋 Project Structure

```
PAutomation/
├── tests/
│   ├── e2e/
│   │   ├── 01-login.spec.ts           (5 login test cases: TC001-TC005)
│   │   ├── 02-products.spec.ts        (5 product test cases: TC006-TC010)
│   │   └── 03-cart-checkout.spec.ts   (5 bonus cart/checkout scenarios)
│   └── pages/
│       ├── BasePage.ts                (Base class with common methods)
│       ├── LoginPage.ts               (Login page interactions)
│       ├── DashboardPage.ts           (Dashboard page interactions)
│       ├── ProductPage.ts             (Product listing page)
│       ├── CartPage.ts                (Shopping cart page)
│       └── CheckoutPage.ts            (Checkout page)
├── data/
│   └── testData.json                  (Test data - users, products, addresses)
├── fixtures/
│   └── fixtures.ts                    (Custom test fixtures)
├── config/
│   └── playwright.config.ts           (Playwright configuration)
├── src/
│   └── utils/
│       └── TestUtils.ts               (Utility functions)
├── package.json
├── tsconfig.json
└── README.md
```

## 🎯 10 Test Cases Overview

### Login Tests (TC001-TC005)
- **TC001**: Valid user login with correct credentials
- **TC002**: Invalid user login with wrong password
- **TC003**: Login with Remember Me option
- **TC004**: Login button disabled with empty fields
- **TC005**: Navigate to forgot password page

`01-login.spec.ts` uses a local Playwright route mock, so these cases are self-contained examples and do not test a live application.

### Product Tests (TC006-TC010)
- **TC006**: Search functionality on dashboard
- **TC007**: View and filter products by category
- **TC008**: Sort products by price
- **TC009**: Add product to cart
- **TC010**: Verify product price is displayed

`02-products.spec.ts` uses a local Playwright route mock for the dashboard and product pages. These are self-contained examples, not tests of a live application.

### Bonus Tests (Cart & Checkout)
- **BONUS-01**: Clear entire cart
- **BONUS-02**: Verify cart totals
- **BONUS-03**: Navigate to checkout from cart
- **BONUS-04**: Continue shopping from cart
- **BONUS-05**: Complete checkout with valid shipping information

## 🚀 Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Build TypeScript
```bash
npm run build
```

### 3. Run All Tests
```bash
npm test
```

### 4. Run Specific Test File
```bash
npx playwright test tests/e2e/01-login.spec.ts
```

### 5. Run Specific Test Case
```bash
npx playwright test -g "TC001"
```

### 6. Debug Mode
```bash
npx playwright test --debug
```

### 7. Headed Mode (See Browser)
```bash
npm run test:headed
```

### 8. View Test Report
```bash
npm run test:report
```

## 🔗 Integration with MCP Server

The PAutomation framework is fully integrated with the MCP server. Use these commands to execute tests via MCP:

### Run via MCP `run_test` tool
```bash
# Run all tests
npx playwright test tests/e2e/

# Run specific file
npx playwright test tests/e2e/01-login.spec.ts

# Run with filter
npx playwright test -g "TC001"

# Run with verbose output
npx playwright test --reporter=verbose
```

### Run via MCP `run_suite` tool
```bash
# Run multiple test files
npx playwright test tests/e2e/01-login.spec.ts tests/e2e/02-products.spec.ts

# Run all E2E tests
npx playwright test tests/e2e/
```

### Analyze via MCP `analyze_failure` tool
After test failures, use the analyze tool to:
- Read test execution logs
- View screenshots from `test-results/`
- Review Playwright traces if available
- Get root cause analysis

## 📝 Page Object Model (POM)

Each page has a dedicated Page Object class with methods for interactions:

### BasePage (Base Class)
- `goto()` - Navigate to URL
- `fillInput()` - Fill input fields
- `click()` - Click elements
- `getText()` - Get element text
- `isVisible()` - Check visibility
- `waitForElement()` - Wait for elements
- `selectDropdown()` - Select dropdown option
- And more utility methods...

### Specific Page Classes
- **LoginPage**: login(), clickForgotPassword(), getErrorMessage()
- **DashboardPage**: search(), logout(), applyFilter()
- **ProductPage**: addToCart(), sortBy(), filterByCategory()
- **CartPage**: removeItem(), updateQuantity(), clearCart()
- **CheckoutPage**: fillShippingInfo(), placeOrder(), selectPaymentMethod()

## 📊 Test Data

Test data is centralized in `data/testData.json`:

```json
{
  "validUsers": [...],
  "invalidUsers": [...],
  "products": [...],
  "shippingAddresses": [...]
}
```

## 🧪 Custom Fixtures

Pre-built fixtures available in `fixtures/fixtures.ts`:

- **authenticatedPage**: Pre-logged-in user
- **pageWithCart**: Page with mock cart items
- **testDataProvider**: Easy access to test data
- **mockedApi**: Mock API responses

## 📦 Configuration

### Environment Variables
```bash
BASE_URL=https://example.com
CI=true  # For CI/CD pipelines
```

### Playwright Config
- Multiple browser support (Chromium, Firefox, WebKit)
- HTML, JSON, and JUnit report generation
- Screenshot on failure
- Video retention on failure
- Trace recording on first retry

## 🔍 Debugging

### Debug Single Test
```bash
npx playwright test 01-login.spec.ts --debug
```

### Inspect Elements
Use Playwright Inspector to:
- Step through tests
- Inspect page elements
- Modify selectors in real-time

### Generate Traces
Traces are automatically captured on failure in `test-results/`

## 📈 Test Reports

After running tests, view reports:

```bash
# HTML Report
npm run test:report

# JSON Report Location
reports/json/results.json

# JUnit XML Report Location
reports/junit/results.xml
```

### Timestamped Allure report

Run the tests and generate an Allure report in a timestamped folder:

```bash
npm run test:allure

# Optionally pass Playwright arguments
npm run test:allure -- --project=chromium
```

Each run stores its raw results and final HTML report together:

```text
reports/allure/<UTC-timestamp>/
├── allure-results/
└── allure-report/
    └── index.html
```

The Allure report is generated as a single HTML file so it can be opened directly. The report is generated even when tests fail, while the command still returns a failing exit code. Allure Report requires Node.js 22.18 or newer.

## 🛠️ Utilities

Use TestUtils class for common operations:

```typescript
import { TestUtils } from '../src/utils/TestUtils';

// In your test
await TestUtils.clickWithRetry(page, selector);
await TestUtils.fillInputSafe(page, selector, value);
await TestUtils.takeScreenshot(page, 'screenshot-name');
await TestUtils.getLocalStorageValue(page, 'key');
```

## 🚦 CI/CD Integration

For continuous integration:

```bash
# In your CI/CD pipeline
npm install
npm run build
npm test -- --reporter=junit

# Generate test report
npm run test:report
```

## 📚 Best Practices

✅ **Page Object Model**: Each page has dedicated class
✅ **Reusable Methods**: Common actions in BasePage
✅ **Test Data Separation**: Centralized test data
✅ **Error Handling**: Try-catch with graceful fallbacks
✅ **Explicit Waits**: waitForElement() instead of hard delays
✅ **Descriptive Names**: Test case IDs (TC001, TC002, etc.)
✅ **Clear Assertions**: expect() with meaningful checks
✅ **Cleanup**: Test fixtures with setup/teardown

## 🤝 Contributing

When adding new tests:

1. Create new test file: `tests/e2e/XX-feature.spec.ts`
2. Create corresponding page objects in `tests/pages/`
3. Add test data to `data/testData.json`
4. Use Page Object Model pattern
5. Follow naming convention: `TCxxx: Description`

## 📞 Support

For issues or questions:
- Check Playwright docs: https://playwright.dev
- Review test examples in `tests/e2e/`
- Check MCP server integration guide in parent folder

## 🎓 Learning Resources

- [Playwright Official Docs](https://playwright.dev)
- [Page Object Model Pattern](https://playwright.dev/docs/pom)
- [Best Practices](https://playwright.dev/docs/best-practices)
- [Debugging Guide](https://playwright.dev/docs/debug)

---

**Ready to run with MCP!** 🚀

Execute tests via MCP server using `run_test` or `run_suite` tools.
