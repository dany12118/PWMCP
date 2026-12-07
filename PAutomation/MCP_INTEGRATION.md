# PAutomation with MCP Integration Guide

## Overview

The **PAutomation** folder contains a complete Playwright test framework with **10 sample test cases** that can be executed through the **MCP Server**.

## 📁 Folder Structure

```
PMCP/
├── MCP/                    ← MCP Server (tool execution engine)
│   ├── src/
│   │   ├── server.ts
│   │   ├── failure-analysis.ts
│   │   ├── test-generator.ts
│   │   ├── test-suite-runner.ts
│   │   └── health-check.ts
│   ├── tests/
│   ├── docs/
│   └── package.json
│
└── PAutomation/            ← Playwright Framework (10 test cases)
    ├── tests/
    │   ├── e2e/
    │   │   ├── 01-login.spec.ts        (5 login tests)
    │   │   ├── 02-products.spec.ts     (5 product tests)
    │   │   └── 03-cart-checkout.spec.ts (5 bonus tests)
    │   └── pages/
    │       ├── BasePage.ts
    │       ├── LoginPage.ts
    │       ├── DashboardPage.ts
    │       ├── ProductPage.ts
    │       ├── CartPage.ts
    │       └── CheckoutPage.ts
    ├── data/
    │   └── testData.json               (Test data)
    ├── fixtures/
    │   └── fixtures.ts                 (Custom fixtures)
    ├── config/
    │   └── playwright.config.ts
    ├── src/
    │   └── utils/
    │       └── TestUtils.ts
    ├── package.json
    ├── tsconfig.json
    └── README.md
```

## 🎯 10 Test Cases

### File: 01-login.spec.ts (5 tests)
1. **TC001**: Valid user login with correct credentials
2. **TC002**: Invalid user login with wrong password
3. **TC003**: Login with Remember Me option
4. **TC004**: Login button disabled with empty fields
5. **TC005**: Navigate to forgot password page

### File: 02-products.spec.ts (5 tests)
6. **TC006**: Search functionality on dashboard
7. **TC007**: View and filter products by category
8. **TC008**: Sort products by price
9. **TC009**: Add product to cart
10. **TC010**: Verify product price is displayed

### File: 03-cart-checkout.spec.ts (5 bonus tests)
- **BONUS-01**: Clear entire cart
- **BONUS-02**: Verify cart totals
- **BONUS-03**: Navigate to checkout from cart
- **BONUS-04**: Continue shopping from cart
- **BONUS-05**: Complete checkout with valid shipping information

## 🚀 How to Run Tests via MCP

### Step 1: Ensure MCP Server is Running

```bash
cd C:\Users\dmetri\VSCode\PMCP\MCP
npm install
npm run build
npm start
```

This starts the MCP server on stdio transport.

### Step 2: Connect to MCP in Copilot

Configure Copilot to connect to your MCP server:
- Use the MCP server configuration in Copilot settings
- Server should be discoverable and responsive

### Step 3: Use MCP Tools to Run Tests

#### Option A: Run All Tests
```
Message to Copilot:
"Run all Playwright tests in PAutomation framework"

This triggers MCP tool: run_test
Command executed: npx playwright test tests/e2e/
Location: C:\Users\dmetri\VSCode\PMCP\PAutomation
```

#### Option B: Run Specific Test File
```
Message to Copilot:
"Run login tests from 01-login.spec.ts"

This triggers MCP tool: run_test
Runs the test and generates a timestamped Allure report under `reports/allure/<timestamp>/`
```

#### Option C: Run Specific Test Case
```
Message to Copilot:
"Run test case TC001 - valid login"

This triggers MCP tool: run_test
Filter: -g "TC001"
Command: npx playwright test -g "TC001"
```

#### Option D: Run Test Suite
```
Message to Copilot:
"Run the full test suite for PAutomation"

This triggers MCP tool: run_suite
Command: npx playwright test tests/e2e/ --reporter=verbose
```

#### Option E: Analyze Test Failures
```
Message to Copilot:
"Analyze the failed test results"

This triggers MCP tool: analyze_failure
Actions:
1. Reads test results from tests/e2e/
2. Reads screenshots from test-results/
3. Reads trace files if available
4. Returns root cause analysis
```

#### Option F: Debug a Test
```
Message to Copilot:
"Debug test TC001"

This triggers MCP tool: run_test with debug mode
Command: npx playwright test 01-login.spec.ts --debug
Opens Playwright Inspector for step-through debugging
```

## 📊 Execution Flow

### Full Test Execution Flow (via MCP)

```
┌─────────────────────────────────────────────────────────────┐
│ User Message to Copilot                                     │
│ "Run all PAutomation tests"                                 │
└──────────────────┬──────────────────────────────────────────┘
                   │
                   ▼
        ┌──────────────────────┐
        │  MCP Client          │
        │  (Copilot)           │
        └──────────┬───────────┘
                   │
                   │ Calls: run_test tool
                   │ with testFile = "tests/e2e/*.spec.ts"
                   │
                   ▼
        ┌──────────────────────────────────┐
        │  MCP Server                      │
        │  (C:\PMCP\MCP\src\server.ts)    │
        └──────────┬───────────────────────┘
                   │
                   │ Executes: npx playwright test
                   │ in PAutomation folder
                   │
                   ▼
        ┌──────────────────────────────────────┐
        │  Playwright Test Runner              │
        │  (tests/e2e/*.spec.ts)               │
        └──────────┬───────────────────────────┘
                   │
                   ├─► TC001 ✅ PASS
                   ├─► TC002 ✅ PASS
                   ├─► TC003 ✅ PASS
                   ├─► TC004 ✅ PASS
                   ├─► TC005 ✅ PASS
                   ├─► TC006 ✅ PASS
                   ├─► TC007 ✅ PASS
                   ├─► TC008 ✅ PASS
                   ├─► TC009 ✅ PASS
                   └─► TC010 ✅ PASS
                   │
                   ▼
        ┌──────────────────────────────────────┐
        │  Test Results                        │
        │  - Console Output                    │
        │  - HTML Report (reports/html/)       │
        │  - JSON Results (reports/json/)      │
        │  - JUnit XML (reports/junit/)        │
        │  - Screenshots (test-results/)       │
        │  - Videos (test-results/)            │
        │  - Traces (test-results/)            │
        └──────────┬───────────────────────────┘
                   │
                   ▼
        ┌──────────────────────────────────────┐
        │  MCP Server Returns Results          │
        │  - Execution Status                  │
        │  - Test Results (Passed/Failed)      │
        │  - Logs & Traces                     │
        └──────────┬───────────────────────────┘
                   │
                   ▼
        ┌──────────────────────────────────────┐
        │  Copilot Displays to User            │
        │  - Test Summary                      │
        │  - Pass/Fail Count                   │
        │  - Detailed Results                  │
        └──────────────────────────────────────┘
```

## 🛠️ MCP Tool Details

### MCP Tool: run_test
**Purpose**: Execute a single test file

**Input Parameters**:
- `testFile`: Path to test file (e.g., "tests/e2e/01-login.spec.ts")

**Example Calls**:
```
1. All tests: "tests/e2e/*.spec.ts" or "tests/e2e/"
2. Single file: "tests/e2e/01-login.spec.ts"
3. With filter: Append " -g TC001"
```

**Output**:
- Test execution status
- Passed/Failed count
- Detailed logs
- Screenshots and traces if failures

### MCP Tool: run_suite
**Purpose**: Execute multiple test files in batch

**Input Parameters**:
- `testFiles`: Array of test file paths
- `reporter`: (optional) "html", "json", "verbose"

**Example**:
```
["tests/e2e/01-login.spec.ts", "tests/e2e/02-products.spec.ts"]
```

### MCP Tool: analyze_failure
**Purpose**: Root cause analysis of test failures

**Process**:
1. Reads test execution logs
2. Reads screenshots from test-results/
3. Reads trace files if available
4. Analyzes error messages
5. Returns concise root cause

**Output**:
- Root cause analysis
- Recommendations
- Related error patterns

### MCP Tool: generate_test
**Purpose**: Create new tests from user stories

**Input**:
- User story
- Acceptance criteria

**Output**:
- Generated .spec.ts file
- Page object updates
- Test data additions
- File location

## 📋 Pre-requisites for MCP Integration

### 1. Install Dependencies (PAutomation)
```bash
cd C:\Users\dmetri\VSCode\PMCP\PAutomation
npm install
```

### 2. Build TypeScript
```bash
npm run build
```

### 3. Verify Setup
```bash
# Test one test case
npx playwright test tests/e2e/01-login.spec.ts -g "TC001"
```

### 4. Configure MCP (MCP folder)
```bash
cd C:\Users\dmetri\VSCode\PMCP\MCP
npm install
npm run build
npm start
```

## 🔄 Test Workflow via MCP

### Workflow 1: Quick Test Run
```
Copilot User: "Run TC001 login test"
                      ↓
MCP Tool: run_test with filter "TC001"
                      ↓
Playwright executes: npx playwright test -g "TC001"
                      ↓
Result: Pass/Fail status displayed in Copilot
```

### Workflow 2: Full Test Suite
```
Copilot User: "Run all PAutomation tests"
                      ↓
MCP Tool: run_suite with testDir = "tests/e2e/"
                      ↓
Playwright executes: npx playwright test tests/e2e/
                      ↓
Generates: HTML Report + JSON Results + JUnit XML
                      ↓
Result: Summary displayed with report links
```

### Workflow 3: Failure Analysis
```
Copilot User: "What caused the test failures?"
                      ↓
MCP Tool: analyze_failure
                      ↓
1. Reads logs
2. Reads screenshots
3. Reads traces
4. Analyzes patterns
                      ↓
Result: Root cause analysis returned to Copilot
```

### Workflow 4: Generate New Test
```
Copilot User: "Create a test for user profile update"
              with story & acceptance criteria
                      ↓
MCP Tool: generate_test
                      ↓
1. Generates test code
2. Creates/updates page objects
3. Adds test data
4. Saves to tests/e2e/
                      ↓
Result: New test file created and ready to run
```

## 📊 Test Data Integration

Test data is in `data/testData.json`:

```json
{
  "validUsers": [
    { "username": "user1@example.com", "password": "Password@123" }
  ],
  "invalidUsers": [
    { "username": "invalid@example.com", "password": "WrongPassword" }
  ],
  "products": [
    { "id": 1, "name": "Laptop", "price": 999.99 }
  ],
  "shippingAddresses": [
    { "firstName": "John", "lastName": "Doe", ... }
  ]
}
```

**How MCP Uses It**:
- Test cases reference testData.json
- MCP can generate tests with new data
- Failing tests analyzed with actual data values

## ✅ Verification Checklist

Before running via MCP, verify:

- [ ] PAutomation folder exists
- [ ] MCP folder exists and has src/server.ts
- [ ] `npm install` completed in both folders
- [ ] `npm run build` succeeds
- [ ] At least one test runs: `npx playwright test tests/e2e/01-login.spec.ts -g "TC001"`
- [ ] MCP server starts: `cd MCP && npm start`
- [ ] Copilot can connect to MCP server

## 🎓 Example Copilot Interactions

### Example 1: Run Login Tests
```
User: "Run the login test cases from PAutomation"

Copilot:
✅ Running: npx playwright test tests/e2e/01-login.spec.ts
   
   Results:
   - TC001: Valid user login ✅ PASS (2.3s)
   - TC002: Invalid login ✅ PASS (1.8s)
   - TC003: Remember Me ✅ PASS (3.1s)
   - TC004: Empty fields ✅ PASS (1.2s)
   - TC005: Forgot password ✅ PASS (2.0s)
   
   Total: 5/5 PASS ✅
```

### Example 2: Run Product Tests
```
User: "Execute the product test suite"

Copilot:
✅ Running: npx playwright test tests/e2e/02-products.spec.ts --reporter=verbose
   
   Results:
   - TC006: Search on dashboard ✅ PASS (2.5s)
   - TC007: Filter by category ✅ PASS (3.0s)
   - TC008: Sort by price ✅ PASS (2.8s)
   - TC009: Add to cart ✅ PASS (2.2s)
   - TC010: Price display ✅ PASS (1.9s)
   
   Total: 5/5 PASS ✅
   
   Report: reports/html/index.html
```

### Example 3: Analyze Failure
```
User: "What went wrong with TC007?"

Copilot:
✅ Analyzing failure for TC007...

Root Cause Analysis:
- Test: Filter products by category
- Status: FAILED
- Error: Category dropdown not responding
- Last Screenshot: test-results/TC007-fail-001.png
- Trace: test-results/TC007-trace.zip

Recommendations:
1. Check if category dropdown selector is correct
2. Add wait condition for dropdown to be clickable
3. Verify test data has products in selected category

Suggested Fix:
  await productPage.waitForElement('[data-testid="category-filter"]');
  await productPage.selectDropdown('[data-testid="category-filter"]', 'Electronics');
```

### Example 4: Generate New Test
```
User: "Create a test for user profile updates"
      Story: "As a user, I want to update my profile"
      Criteria: "Name, email, and avatar can be updated"

Copilot:
✅ Generating test from requirements...

Created:
- File: tests/e2e/04-profile.spec.ts
- Page Object: tests/pages/ProfilePage.ts
- Test Cases:
  - TC011: Update profile name
  - TC012: Update profile email
  - TC013: Update profile avatar

Ready to run:
  npx playwright test tests/e2e/04-profile.spec.ts
```

## 🔗 Integration Architecture

```
Copilot
  │
  ├─ MCP Client
  │    │
  │    ├─ Tool: run_test
  │    ├─ Tool: run_suite
  │    ├─ Tool: analyze_failure
  │    └─ Tool: generate_test
  │
  └─► MCP Server (stdio transport)
       │
       └─► Command Executor
            │
            ├─► npx playwright test
            │    │
            │    └─► PAutomation/tests/e2e/
            │         │
            │         ├─► 01-login.spec.ts (TC001-TC005)
            │         ├─► 02-products.spec.ts (TC006-TC010)
            │         └─► 03-cart-checkout.spec.ts (BONUS)
            │
            └─► Test Results
                 │
                 ├─► Console logs
                 ├─► HTML reports
                 ├─► JSON results
                 ├─► Screenshots
                 ├─► Videos
                 └─► Traces
```

## 🚨 Troubleshooting

### Issue: Tests not found
```
Solution: Ensure PAutomation/tests/e2e/ contains .spec.ts files
Check: ls C:\Users\dmetri\VSCode\PMCP\PAutomation\tests\e2e\
```

### Issue: MCP server not responding
```
Solution: Restart MCP server
cd C:\Users\dmetri\VSCode\PMCP\MCP
npm start
```

### Issue: Playwright not installed
```
Solution: Install dependencies
cd C:\Users\dmetri\VSCode\PMCP\PAutomation
npm install
```

### Issue: Tests timeout
```
Solution: Increase timeout in playwright.config.ts
timeout: 30000  // 30 seconds
```

## 📚 Documentation References

- [MCP Server Guide](../MCP/README.md)
- [PAutomation README](./README.md)
- [Playwright Docs](https://playwright.dev)

---

**Ready to run PAutomation with MCP!** 🚀
