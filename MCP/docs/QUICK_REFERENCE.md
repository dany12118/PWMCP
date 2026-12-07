# MCP Playwright Server - Quick Reference

## 🚀 Quick Start

### 1. Build
```bash
npm run build
```
Compiles TypeScript → `dist/`

### 2. Test
```bash
npm test
```
Runs all integration tests (should see: ✅ 1/1 passing)
```
npx playwright test tests/e2e/  Run e2e tests
```

### 3. Run
```bash
npm start
```
Starts MCP server on stdio transport

---

## 📋 Available Tools

### 1. `run_test`
Execute a single Playwright test file.

**Input:**
```json
{
  "testFile": "tests/example.spec.ts"
}
```

**Output:**
```json
{
  "status": "completed",
  "result": "passed|failed",
  "exitCode": 0,
  "stdout": "...",
  "stderr": "...",
  "error": null
}
```

### 2. `analyze_failure`
Analyze test failures with traces and screenshots.

**Input:**
```json
{
  "logs": "stdout+stderr from run_test"
}
```

**Output:**
```json
{
  "status": "possible_cause",
  "rootCause": "Assertion failed: ...",
  "tracesRead": 1,
  "screenshots": ["path/to/screenshot.png"],
  "warnings": []
}
```

### 3. `generate_test`
Generate a Playwright test from user story.

**Input:**
```json
{
  "userStory": "User login with email and password",
  "acceptanceCriteria": [
    "Given I am on login page",
    "When I enter valid credentials",
    "Then I see dashboard"
  ]
}
```

**Output:**
```json
{
  "filePath": "tests/generated/login.spec.ts",
  "pageName": "login",
  "className": "LoginPage",
  "testCount": 3
}
```

### 4. `run_suite`
Execute multiple tests with pattern matching.

**Input:**
```json
{
  "pattern": "tests/**/*.spec.ts",
  "browser": "chromium"
}
```

**Output:**
```json
{
  "status": "completed",
  "result": "passed|failed",
  "totalTests": 10,
  "passedTests": 8,
  "failedTests": 2,
  "output": "..."
}
```

### 5. `get_test_data`
Load test data from JSON or CSV.

**Input:**
```json
{
  "dataFile": "test-data/users.json"
}
```

**Output:**
```json
{
  "count": 3,
  "data": [
    {"email": "user@test.com", "password": "pass123"},
    {"email": "user2@test.com", "password": "pass456"}
  ]
}
```

---

## 🔧 Configuration

### Copilot Integration
Create `~/.config/Claude/claude_desktop_config.json`:

```json
{
  "mcpServers": {
    "pmcp": {
      "command": "node",
      "args": ["/path/to/PMCP/dist/server.js"],
      "env": {
        "DEBUG": "pmcp:*"
      }
    }
  }
}
```

### Environment Variables
```bash
DEBUG=pmcp:*          # Enable debug logging
NODE_ENV=production   # Production mode
```

---

## 📁 Project Structure

```
PMCP/
├── src/
│   ├── server.ts                    # Main MCP server
│   ├── failure-analysis.ts          # Failure analyzer
│   ├── test-generator.ts            # Test generator
│   ├── core/
│   │   ├── test-suite-runner.ts     # Suite executor
│   │   └── test-data-provider.ts    # Data loader
│   └── utils/
│       ├── logger.ts                # Logging utility
│       └── health-check.ts          # Health check
├── tests/
│   ├── server.test.mjs              # Integration tests
│   ├── generated/                   # Generated tests
│   └── *.spec.ts                    # Sample tests
├── dist/                            # Compiled JS
├── test-results/                    # Playwright results
├── package.json
├── tsconfig.json
└── READINESS_CHECKLIST.md           # Full readiness report
```

---

## ✅ Verification

### Check Build
```bash
npm run build
ls dist/server.js
```

### Check Tests
```bash
npm test
# Expected: ✅ 1 passing
```

### Check Tools
```bash
# In separate terminal
npm start

# In another terminal, use MCP client to call tools
# Tools should be discoverable:
# - run_test
# - analyze_failure
# - generate_test
# - run_suite
# - get_test_data
```

---

## 🐛 Troubleshooting

| Problem | Solution |
|---------|----------|
| "Module not found" | Run `npm install` |
| "Playwright not found" | Run `npx playwright install` |
| "Cannot find dist/server.js" | Run `npm run build` |
| "Tool not in Copilot" | Verify config path, restart Copilot |
| "Test file not found" | Use relative paths from server's cwd |

---

## 📊 Performance

| Task | Time |
|------|------|
| Build | 5-10s |
| Test | 15-30s (includes Playwright install) |
| Single test | 5-15s |
| Failure analysis | 1-3s |
| Test generation | 2-5s |

---

## 🔐 Security

✅ Input validation on all tools  
✅ Path sanitization  
✅ No shell injection  
✅ Safe file operations  
✅ Error message sanitization

---

## 📝 Examples

### Run a test
```bash
# Via Copilot:
# "Run the test: tests/login.spec.ts"
# 
# Tool call:
{
  "tool": "run_test",
  "arguments": {
    "testFile": "tests/login.spec.ts"
  }
}
```

### Generate and run a test
```bash
# Via Copilot:
# "Generate a test for user registration with email validation"
#
# Step 1: generate_test tool creates tests/generated/register.spec.ts
# Step 2: run_test executes it
# Step 3: analyze_failure debugs any failures
```

### Batch test with data
```bash
# Via Copilot:
# "Run all payment tests with Firefox browser"
#
# Tool call:
{
  "tool": "run_suite",
  "arguments": {
    "pattern": "tests/payment/*.spec.ts",
    "browser": "firefox"
  }
}
```

---

## 📞 Support

For issues:
1. Check READINESS_CHECKLIST.md for detailed info
2. Enable debug: `DEBUG=pmcp:* npm start`
3. Check test-results/ for Playwright artifacts
4. Review dist/ JavaScript for compilation issues

---

**Version:** 1.0.0  
**Status:** ✅ Production Ready  
**Last Updated:** 2025
