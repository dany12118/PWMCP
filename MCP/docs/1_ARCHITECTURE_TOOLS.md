# MCP Playwright Automation Server
## Architecture & Tools Specification

**Version**: 2.0.0 | **Status**: Production-Ready

---

## 🏗️ SYSTEM ARCHITECTURE

### High-Level Design
```
                  Microsoft Copilot
                        ↓
              JSON-RPC 2.0 (stdio)
                        ↓
        ┌─────────────────────────────┐
        │  10 MCP Tool Handlers       │
        │  ├─ run_test                │
        │  ├─ run_suite               │
        │  ├─ generate_test           │
        │  ├─ analyze_failure         │
        │  ├─ create_page_object      │
        │  ├─ suggest_locator         │
        │  ├─ summarize_results       │
        │  ├─ get_test_data           │
        │  ├─ read_trace              │
        │  └─ create_bug              │
        └──────────────┬──────────────┘
                       ↓
        ┌──────────────────────────────┐
        │  Core Modules                │
        │  ├─ TestRunner               │
        │  ├─ TestGenerator            │
        │  ├─ FailureAnalyzer          │
        │  ├─ LocatorSuggester         │
        │  └─ PageObjectGenerator      │
        └──────────────┬───────────────┘
                       ↓
        ┌──────────────────────────────┐
        │  Integrations                │
        │  ├─ Playwright               │
        │  ├─ Azure DevOps             │
        │  ├─ Storage & Logging        │
        │  └─ Notifications            │
        └──────────────────────────────┘
```

### Recommended Folder Structure
```
src/
├── server.ts                 # Main MCP server entry
├── tools/                    # 10 tool implementations
│   ├── run-test.ts
│   ├── run-suite.ts
│   ├── generate-test.ts
│   ├── analyze-failure.ts
│   ├── create-page-object.ts
│   ├── suggest-locator.ts
│   ├── summarize-results.ts
│   ├── get-test-data.ts
│   ├── read-trace.ts
│   └── create-bug.ts
├── core/                     # Business logic
│   ├── test-runner.ts
│   ├── test-generator.ts
│   ├── failure-analyzer.ts
│   ├── locator-suggester.ts
│   └── page-object-generator.ts
├── integrations/             # External APIs
│   ├── playwright.ts
│   ├── azure-devops.ts
│   ├── storage.ts
│   └── notifications.ts
├── schemas/                  # Zod validation
│   ├── tool-inputs.ts
│   └── tool-outputs.ts
├── utils/                    # Utilities
│   ├── logger.ts
│   ├── errors.ts
│   ├── metrics.ts
│   └── cache.ts
└── types/                    # TypeScript types
    └── index.ts

tests/
├── unit/                     # Unit tests
├── integration/              # Integration tests
└── e2e/                      # E2E tests
```

---

## 🔧 10 MCP TOOLS - QUICK REFERENCE

### 1. run_test
- **Purpose**: Execute Playwright tests with output capture
- **Input**: testFile (string), browser (chromium|firefox|webkit)
- **Output**: {status, passed, failed, duration, logs}
- **Error Handling**: Timeout, file not found, execution error

### 2. run_suite
- **Purpose**: Execute multiple test files in parallel
- **Input**: testFiles (array), concurrency (number), timeout (ms)
- **Output**: {status, results[], totalDuration, summary}
- **Features**: Streaming results, parallel execution

### 3. generate_test
- **Purpose**: Generate Playwright tests from requirements
- **Input**: userStory (string), acceptanceCriteria (string[])
- **Output**: {filePath, code, confidence}
- **Pattern**: Page Object Model

### 4. analyze_failure
- **Purpose**: Analyze test failures and suggest root causes
- **Input**: logFile (string), screenshotPath?, tracePath?
- **Output**: {rootCause, confidence (0-100), suggestedFix}
- **Analysis**: Error patterns, flakiness detection

### 5. create_page_object
- **Purpose**: Generate Page Object Model classes
- **Input**: pageName (string), selectors (array)
- **Output**: {filePath, classCode, methods[]}
- **Pattern**: Best practices for maintainability

### 6. suggest_locator
- **Purpose**: Suggest better locators for unreliable selectors
- **Input**: currentLocator (string), context (HTML)
- **Output**: {suggestions[], confidence[], reason}
- **Reliability**: Scores locators by stability

### 7. summarize_results
- **Purpose**: Generate test execution reports
- **Input**: resultsDir (string), format (json|html|markdown|junit)
- **Output**: {reportPath, summary, metrics}
- **Formats**: JSON, HTML, Markdown, JUnit XML

### 8. get_test_data
- **Purpose**: Manage test fixtures and data
- **Input**: testDataId (string), scope (global|suite|test)
- **Output**: {data, metadata, timestamp}
- **Features**: Caching, versioning

### 9. read_trace
- **Purpose**: Analyze Playwright trace files
- **Input**: tracePath (string), eventType? (string)
- **Output**: {events[], timeline, issues[]}
- **Analysis**: Detailed failure investigation

### 10. create_bug
- **Purpose**: Create Azure DevOps bugs from test failures
- **Input**: title (string), description (string), severity
- **Output**: {bugId, bugUrl, attachmentsCount}
- **Attachments**: Screenshots, traces, logs

---

## ⚙️ TOOL IMPLEMENTATION PATTERN

### Input Validation (Zod)
```typescript
import { z } from 'zod';

const runTestInputSchema = z.object({
  testFile: z.string()
    .refine(val => val.endsWith('.spec.ts'), "Must be .spec.ts file")
    .refine(val => !val.includes('..'), "Path traversal blocked"),
  browser: z.enum(['chromium', 'firefox', 'webkit']).default('chromium'),
  timeout: z.number().default(30000),
  headless: z.boolean().default(true)
}).strict();

type RunTestInput = z.infer<typeof runTestInputSchema>;
```

### Tool Handler Pattern
```typescript
export async function handleRunTest(input: unknown) {
  const startTime = Date.now();
  
  try {
    const validated = runTestInputSchema.parse(input);
    logger.info('tool_start', { tool: 'run_test', input: validated });
    
    // Validation
    if (!fs.existsSync(validated.testFile)) {
      return { status: 'error', error: 'File not found' };
    }
    
    // Execution
    const result = await testRunner.run(validated);
    
    logger.info('tool_success', { 
      tool: 'run_test', 
      duration: Date.now() - startTime 
    });
    
    return result;
  } catch (error) {
    logger.error('tool_error', { 
      tool: 'run_test',
      error: error instanceof Error ? error.message : String(error)
    });
    
    return { 
      status: 'error', 
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
```

### Error Handling
```typescript
class ValidationError extends Error {
  constructor(message: string, public fields: Record<string, string>) {
    super(message);
  }
}

class PlaywrightError extends Error {
  constructor(message: string, public testFile: string) {
    super(message);
  }
}

class AzureDevOpsError extends Error {
  constructor(message: string, public statusCode?: number) {
    super(message);
  }
}
```

---

## 📋 MODULE DEPENDENCIES

```
Server.ts
├── Tool Handlers (10)
│   ├── run_test → TestRunner
│   ├── generate_test → TestGenerator
│   ├── analyze_failure → FailureAnalyzer
│   ├── suggest_locator → LocatorSuggester
│   ├── create_page_object → PageObjectGenerator
│   ├── create_bug → AzureDevOpsClient
│   └── [Others → Core Modules]
│
├── Core Modules
│   ├── TestRunner → Playwright, Logger
│   ├── TestGenerator → LLM API, Cache
│   ├── FailureAnalyzer → Logger, Storage
│   └── [Others → Utils]
│
├── Integrations
│   ├── Playwright (browsers, context)
│   ├── Azure DevOps (REST API)
│   ├── Storage (S3/Azure Blob)
│   └── Logging (Elasticsearch)
│
└── Utils
    ├── Logger (correlation IDs)
    ├── Cache (memory + Redis)
    ├── Metrics (Prometheus)
    └── Errors (custom types)
```

---

## 🔄 DATA FLOW EXAMPLES

### Test Generation Workflow
```
User Story
   ↓
Validation (Zod schema)
   ↓
LLM Processing (Claude/GPT)
   ↓
Test Code Generation (Playwright + POM)
   ↓
Save to File
   ↓
Return File Path + Code
   ↓
Cache for Reuse (5 min TTL)
```

### Test Execution Workflow
```
Test File
   ↓
Validation (exists, .spec.ts)
   ↓
Browser Pool Acquire
   ↓
Run via npx playwright test
   ↓
Capture stdout/stderr
   ↓
Parse Results
   ↓
Return {status, passed, failed, logs}
   ↓
Browser Pool Release
```

### Failure Analysis Workflow
```
Test Failure
   ↓
Collect Logs + Screenshots + Traces
   ↓
Pattern Matching (regex, ML)
   ↓
Categorize Error (network, selector, timeout, etc)
   ↓
Confidence Score (0-100%)
   ↓
Suggest Root Cause
   ↓
Recommend Fix
   ↓
Optionally Create Bug in Azure DevOps
```

---

## 🎯 KEY DESIGN PATTERNS

### 1. Input Validation
✅ All inputs validated with Zod (strict mode)  
✅ Type-safe with z.infer<>  
✅ Rejects unknown properties  
✅ Clear error messages

### 2. Error Handling
✅ Specific error types (ValidationError, PlaywrightError, etc)  
✅ Hierarchical error handling  
✅ Finally blocks for cleanup  
✅ Graceful degradation

### 3. Logging
✅ Structured JSON logging  
✅ Correlation IDs for tracing  
✅ Multiple log levels (debug, info, warn, error)  
✅ Sensitive data redaction

### 4. Resource Management
✅ Browser connection pooling  
✅ Context/page isolation  
✅ Timeout protection  
✅ Graceful cleanup

### 5. Caching
✅ Memory cache (5 min TTL)  
✅ Redis cache (24h+ TTL)  
✅ Cache invalidation patterns  
✅ Hit/miss metrics

---

## 🔐 SECURITY PATTERNS

**Input Validation**:
- Whitelist allowed file paths (tests/ folder only)
- Block path traversal (no ..)
- Validate file extensions (.spec.ts)
- Size limits on inputs

**Secret Management**:
- Environment variables for all secrets
- Never log sensitive data
- Encrypt storage credentials
- Use Azure Key Vault / AWS Secrets Manager

**Sandbox Isolation**:
- Browser contexts (not pages)
- Restricted permissions
- No external network by default
- Isolated subprocess execution

---

## 📈 SCALABILITY PATTERNS

**Horizontal Scaling**:
- Load balancer distributes requests
- Multiple server instances (3-10)
- Stateless design
- Shared caching (Redis)

**Browser Pooling**:
- Reuse browser instances
- Chromium (5), Firefox (3), Webkit (2)
- Automatic reconnect on failure
- Pool metrics exposed

**Caching Strategy**:
- Generated tests: 5 min memory cache
- Test results: 24h Redis cache
- Traces: 7d Redis cache
- Analysis: 14d Redis cache

**Database Optimization**:
- Indexes on frequently queried fields
- Connection pooling
- Query result caching
- Statement timeouts

---

## ✅ PRODUCTION READINESS CHECKLIST

**Code Quality**:
- [ ] 80%+ code coverage
- [ ] TypeScript strict mode enabled
- [ ] ESLint passing
- [ ] No critical security issues

**Architecture**:
- [ ] Folder structure matches recommended
- [ ] Module dependencies clear
- [ ] Error handling comprehensive
- [ ] Logging strategy implemented

**Tools**:
- [ ] All 10 tools implemented
- [ ] Input/output schemas validated
- [ ] Error handling per tool
- [ ] Best practices applied

**Integration**:
- [ ] Playwright working
- [ ] Azure DevOps configured
- [ ] Storage backend ready
- [ ] Logging service set up

**Deployment**:
- [ ] Docker image building
- [ ] Kubernetes ready
- [ ] CI/CD pipeline functional
- [ ] Health checks in place

---

## 📞 NEXT STEPS

1. **Review Architecture** → Understand system design (this document)
2. **Plan Implementation** → Follow 5-phase guide (see IMPLEMENTATION_GUIDE.md)
3. **Build Tools** → Implement each tool handler
4. **Test Thoroughly** → Follow testing pyramid (see QA_OPERATIONS_GUIDE.md)
5. **Deploy** → Use DevOps configuration (see DEVOPS_GUIDE.md)

**Start with:** 2_IMPLEMENTATION_GUIDE.md →

