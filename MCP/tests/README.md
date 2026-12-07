# Tests Directory

## 📋 Structure

```
tests/
├── README.md                    ← This file
├── server.test.mjs              ← MCP Server integration tests (1/1 ✅)
├── unit.test.mjs                ← Unit tests (compiled from .ts)
├── unit.test.ts                 ← Unit tests (TypeScript source)
└── e2e/                         ← End-to-End tests (Playwright examples)
    ├── checkout.spec.ts         Example e2e test
    ├── login.spec.ts            Example e2e test
    ├── profile.spec.ts          Example e2e test
    ├── register.spec.ts         Example e2e test
    ├── search.spec.ts           Example e2e test
    └── user.spec.ts             Example e2e test
```

---

## 🧪 Test Types

### 1. MCP Server Integration Tests
**File:** `server.test.mjs`
- **Purpose:** Tests the MCP server and all 5 tools
- **Coverage:** Tool discovery, execution, failure handling
- **Status:** ✅ 1/1 passing
- **Run:** `npm test`

### 2. Unit Tests
**Files:** `unit.test.ts` / `unit.test.mjs`
- **Purpose:** Tests individual functions and modules
- **Status:** Available for extension
- **Run:** `npm test` (included in full test suite)

### 3. End-to-End Tests
**Directory:** `e2e/`
- **Purpose:** Example Playwright tests for reference
- **Files:** 6 sample tests (checkout, login, profile, register, search, user)
- **Run:** `npx playwright test tests/e2e/`
- **Note:** These are examples; modify as needed for your app

---

## 🚀 Running Tests

### Run all tests
```bash
npm test
```
Expected output: `✅ 1/1 passing` (MCP server integration test)

### Run only e2e tests
```bash
npx playwright test tests/e2e/
```

### Run specific e2e test
```bash
npx playwright test tests/e2e/login.spec.ts
```

### Run with debugging
```bash
npx playwright test tests/e2e/ --debug
```

### Run with specific browser
```bash
npx playwright test tests/e2e/ --project=firefox
```

---

## 📝 Example E2E Tests

### login.spec.ts
Example test for user login functionality:
- Navigates to login page
- Enters credentials
- Verifies dashboard appears
- Uses Page Object Model pattern

### checkout.spec.ts
Example test for checkout flow:
- Adds items to cart
- Proceeds to checkout
- Completes purchase
- Verifies order confirmation

### And more...
- **profile.spec.ts** - User profile updates
- **register.spec.ts** - New user registration
- **search.spec.ts** - Search functionality
- **user.spec.ts** - User operations

---

## 🔧 Test Configuration

Playwright config is at: `playwright.config.ts` (root directory)

Key settings:
- **Test directory:** `tests/`
- **Output directory:** `test-results/`
- **Browsers:** chromium, firefox, webkit
- **Timeout:** 30 seconds per test

---

## 📊 Test Results

Test results are saved to: `test-results/`

Each test run generates:
- **Screenshots** (on failure)
- **Traces** (for debugging)
- **Videos** (optional)
- **HTML Report** (interactive)

View HTML report:
```bash
npx playwright show-report
```

---

## ✅ Best Practices

### For E2E Tests
1. Use Page Object Model pattern
2. Use meaningful test names
3. Add appropriate waits
4. Clean up data after tests
5. Test user workflows

### For MCP Tests
1. Test tool registration
2. Test input validation
3. Test error handling
4. Test cross-platform compatibility
5. Test integration paths

---

## 🐛 Debugging Failed Tests

### View trace
```bash
npx playwright show-trace test-results/trace.zip
```

### Run in debug mode
```bash
npx playwright test --debug
```

### Run with headed mode (see browser)
```bash
npx playwright test --headed
```

### Check test-results/ folder
- **Screenshots**: Visual evidence of failure
- **Traces**: Step-by-step execution
- **Video**: Full test recording

---

## 📖 Adding New Tests

### Create a new e2e test
```typescript
import { test, expect } from '@playwright/test';

test('should do something', async ({ page }) => {
  await page.goto('https://example.com');
  await expect(page).toHaveTitle('Expected Title');
  // Add more steps...
});
```

### Save as: `tests/e2e/feature.spec.ts`

### Run your test
```bash
npx playwright test tests/e2e/feature.spec.ts
```

---

## 🎯 Test Organization

```
tests/
├── Integration Tests (server.test.mjs)
│   └── MCP server and tools
│
├── Unit Tests (unit.test.ts)
│   └── Individual functions
│
└── E2E Tests (e2e/)
    └── User workflow scenarios
```

---

## 🚀 Continuous Integration

Tests run automatically in CI/CD:
- **GitHub Actions:** `.github/workflows/*.yml`
- **On:** Push, Pull Request, Schedule
- **Coverage:** All test types
- **Fail:** Build fails if tests fail

---

## 📞 Support

For test issues:
1. Check `test-results/` folder for details
2. Run with `--debug` flag
3. Review Playwright documentation
4. Check test file for syntax errors

---

## 📝 Notes

- E2E tests are examples; customize for your application
- Tests run in parallel by default (can be disabled)
- Each test should be independent
- Clean up resources after each test
- Use descriptive test names

---

**Version:** 1.0.0  
**Status:** ✅ All tests passing  
**Last Updated:** 2025
