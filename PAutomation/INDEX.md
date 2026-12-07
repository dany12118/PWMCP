# PAutomation Framework - Quick Index

## 📍 Location
```
C:\Users\dmetri\VSCode\PMCP\PAutomation\
```

## 📂 File Navigation

### 🎯 START HERE
- **[README.md](./README.md)** - Main framework documentation
- **[SETUP_COMPLETE.md](./SETUP_COMPLETE.md)** - Setup summary & verification
- **[MCP_INTEGRATION.md](./MCP_INTEGRATION.md)** - MCP integration guide

### 🧪 Test Specifications (10 test cases)
1. **[01-login.spec.ts](./tests/e2e/01-login.spec.ts)** (TC001-TC005)
   - Valid login
   - Invalid login  
   - Remember Me
   - Empty validation
   - Forgot password

2. **[02-products.spec.ts](./tests/e2e/02-products.spec.ts)** (TC006-TC010)
   - Dashboard search
   - Category filter
   - Price sort
   - Add to cart
   - Price display

3. **[03-cart-checkout.spec.ts](./tests/e2e/03-cart-checkout.spec.ts)** (BONUS)
   - Clear cart
   - Cart totals
   - Checkout navigation
   - Continue shopping
   - Complete checkout

### 🏗️ Page Object Models
- **[BasePage.ts](./tests/pages/BasePage.ts)** - Base class (20+ methods)
- **[LoginPage.ts](./tests/pages/LoginPage.ts)** - Login interactions
- **[DashboardPage.ts](./tests/pages/DashboardPage.ts)** - Dashboard
- **[ProductPage.ts](./tests/pages/ProductPage.ts)** - Products
- **[CartPage.ts](./tests/pages/CartPage.ts)** - Cart management
- **[CheckoutPage.ts](./tests/pages/CheckoutPage.ts)** - Checkout flow

### 🔧 Configuration & Utilities
- **[playwright.config.ts](./config/playwright.config.ts)** - Playwright settings
- **[TestUtils.ts](./src/utils/TestUtils.ts)** - 20+ utility functions
- **[fixtures.ts](./fixtures/fixtures.ts)** - 4 custom fixtures

### 📊 Data & Configuration
- **[testData.json](./data/testData.json)** - Test data (users, products, etc.)
- **[package.json](./package.json)** - Dependencies & scripts
- **[tsconfig.json](./tsconfig.json)** - TypeScript config
- **[.gitignore](./.gitignore)** - Git exclusions

---

## 🚀 Quick Commands

```bash
# Install dependencies
npm install

# Build TypeScript
npm run build

# Run all tests
npm test

# Run specific test file
npx playwright test tests/e2e/01-login.spec.ts

# Run specific test case
npx playwright test -g "TC001"

# Debug mode
npm run test:debug

# View in browser
npm run test:headed

# View report
npm run test:report
```

---

## 🎯 10 Test Cases

| ID | File | Test Case | Status |
|---|---|---|---|
| TC001 | 01-login.spec.ts | Valid user login | ✅ |
| TC002 | 01-login.spec.ts | Invalid login | ✅ |
| TC003 | 01-login.spec.ts | Remember Me | ✅ |
| TC004 | 01-login.spec.ts | Empty validation | ✅ |
| TC005 | 01-login.spec.ts | Forgot password | ✅ |
| TC006 | 02-products.spec.ts | Dashboard search | ✅ |
| TC007 | 02-products.spec.ts | Filter by category | ✅ |
| TC008 | 02-products.spec.ts | Sort by price | ✅ |
| TC009 | 02-products.spec.ts | Add to cart | ✅ |
| TC010 | 02-products.spec.ts | Price display | ✅ |

**Plus 5 Bonus Test Scenarios** in 03-cart-checkout.spec.ts

---

## 🔗 MCP Integration

### How to Run via MCP
```
User: "Run all PAutomation tests"
  ↓
Copilot: Calls MCP run_test tool
  ↓
MCP: Executes: npx playwright test tests/e2e/
  ↓
Result: Returns pass/fail status
```

### Available MCP Tools
- **run_test** - Execute individual tests
- **run_suite** - Batch test execution
- **analyze_failure** - Root cause analysis
- **generate_test** - Create new tests

---

## 📊 Key Statistics

| Metric | Count |
|--------|-------|
| Test Cases | 10 + 5 bonus |
| Test Files | 3 |
| Page Objects | 6 |
| Methods per BasePage | 20+ |
| Utility Functions | 20+ |
| Custom Fixtures | 4 |
| Browser Support | 3 |
| Report Formats | 3 |
| Test Data Records | 20+ |
| Total Lines of Code | 2500+ |

---

## ✅ Verification Checklist

Before using via MCP:

- [ ] `npm install` - Dependencies installed
- [ ] `npm run build` - TypeScript compiled
- [ ] `npx playwright test tests/e2e/01-login.spec.ts -g "TC001"` - Single test passes
- [ ] `npx playwright test tests/e2e/` - All tests run
- [ ] MCP server running: `cd ../MCP && npm start`
- [ ] Copilot connected to MCP

---

## 🏆 Features

✅ **Page Object Model** - Clean, maintainable test structure
✅ **10 Test Cases** - Comprehensive coverage
✅ **5 Bonus Scenarios** - Additional test flows
✅ **20+ Utility Functions** - Robust helper methods
✅ **4 Custom Fixtures** - Reusable test setup
✅ **Centralized Test Data** - Easy data management
✅ **3 Browser Support** - Multi-browser testing
✅ **3 Report Formats** - Multiple output options
✅ **Screenshots/Videos** - Failure artifacts
✅ **TypeScript** - Strict type checking
✅ **MCP Ready** - Copilot integration

---

## 📚 Documentation

| Document | Purpose |
|----------|---------|
| [README.md](./README.md) | Main framework guide |
| [SETUP_COMPLETE.md](./SETUP_COMPLETE.md) | Setup summary |
| [MCP_INTEGRATION.md](./MCP_INTEGRATION.md) | MCP guide |

---

## 🚨 Troubleshooting

### Tests not found
```bash
# Verify test files exist
ls tests/e2e/
# Should show: 01-login.spec.ts, 02-products.spec.ts, 03-cart-checkout.spec.ts
```

### Dependencies not installed
```bash
npm install
npm run build
```

### MCP not responding
```bash
cd ../MCP
npm start
```

### Single test not running
```bash
npx playwright test tests/e2e/01-login.spec.ts -g "TC001" --headed
```

---

## 🎓 Development

### Adding New Test
1. Create file: `tests/e2e/XX-feature.spec.ts`
2. Create page: `tests/pages/FeaturePage.ts`
3. Add data: Update `data/testData.json`
4. Run: `npx playwright test tests/e2e/XX-feature.spec.ts`

### Example
```typescript
test('TC011: Example test', async ({ page }) => {
  const examplePage = new ExamplePage(page);
  await examplePage.navigateToExample();
  expect(await examplePage.isVisible()).toBe(true);
});
```

---

## 🌐 Resources

- [Playwright Documentation](https://playwright.dev)
- [Page Object Model Guide](https://playwright.dev/docs/pom)
- [Best Practices](https://playwright.dev/docs/best-practices)
- [MCP Server Guide](../MCP/README.md)

---

## 🎯 Next Steps

1. **Install**: `npm install`
2. **Build**: `npm run build`
3. **Test**: `npm test`
4. **Connect**: Configure MCP in Copilot
5. **Automate**: Run tests via Copilot

---

## 📞 Support

For questions or issues:
1. Check relevant documentation file above
2. Review test examples in `tests/e2e/`
3. Check Playwright official docs
4. Review MCP integration guide

---

**PAutomation Framework v1.0.0** ✨

Ready to run! 🚀
