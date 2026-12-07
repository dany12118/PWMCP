# MCP Playwright Automation Server
## 5-Phase Implementation Guide

**Version**: 2.0.0 | **Timeline**: 20 Days (2-3 Developers)

---

## 📅 PHASE 1: PROJECT SETUP (Day 1) - 2 hours

### Create Folder Structure
```bash
# From C:\Users\dmetri\VSCode\PMCP
mkdir -p src/{tools,core,integrations,schemas,utils,types}
mkdir -p tests/{unit,integration,e2e}
mkdir -p dist
```

### Initialize npm & TypeScript
```bash
npm init -y
npm install --save-dev typescript @types/node ts-node
npm install @modelcontextprotocol/sdk zod
npm install playwright

# Create TypeScript config
npx tsc --init
```

### Configure tsconfig.json
```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "ESNext",
    "lib": ["ES2020"],
    "rootDir": "./src",
    "outDir": "./dist",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

### Configure package.json Scripts
```json
{
  "scripts": {
    "build": "tsc",
    "dev": "ts-node src/server.ts",
    "start": "node dist/server.js",
    "lint": "eslint src --ext .ts",
    "format": "prettier --write src",
    "test": "vitest",
    "test:unit": "vitest run --reporter=verbose",
    "test:integration": "vitest run tests/integration",
    "type-check": "tsc --noEmit"
  }
}
```

---

## 📚 PHASE 2: CORE MODULES (Days 2-5) - 32 hours

### Logger Implementation (src/utils/logger.ts)
```typescript
import winston from 'winston';

export class Logger {
  private logger: winston.Logger;

  constructor(service: string) {
    this.logger = winston.createLogger({
      defaultMeta: { service },
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.json(),
        winston.format.printf(({ timestamp, level, message, ...meta }) => {
          return JSON.stringify({
            timestamp,
            level,
            message,
            correlationId: meta.correlationId || 'N/A',
            ...meta
          });
        })
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
        new winston.transports.File({ filename: 'logs/combined.log' })
      ]
    });
  }

  debug(message: string, meta?: any) {
    this.logger.debug(message, meta);
  }

  info(message: string, meta?: any) {
    this.logger.info(message, meta);
  }

  warn(message: string, meta?: any) {
    this.logger.warn(message, meta);
  }

  error(message: string, meta?: any, error?: Error) {
    this.logger.error(message, { ...meta, error: error?.stack });
  }
}

export const logger = new Logger('mcp-playwright');
```

### Zod Schemas (src/schemas/tool-inputs.ts)
```typescript
import { z } from 'zod';

export const runTestInputSchema = z.object({
  testFile: z.string()
    .refine(val => val.endsWith('.spec.ts'), "Must be .spec.ts file")
    .refine(val => !val.includes('..'), "Path traversal blocked"),
  browser: z.enum(['chromium', 'firefox', 'webkit']).default('chromium'),
  timeout: z.number().min(1000).default(30000),
  headless: z.boolean().default(true)
}).strict();

export const generateTestInputSchema = z.object({
  userStory: z.string().min(10).max(1000),
  acceptanceCriteria: z.array(z.string()).min(1).max(10),
  pageObjectModel: z.boolean().default(true)
}).strict();

export const analyzeFailureInputSchema = z.object({
  logFile: z.string(),
  screenshotPath: z.string().optional(),
  tracePath: z.string().optional()
}).strict();

export const createBugInputSchema = z.object({
  testFile: z.string(),
  testName: z.string(),
  errorMessage: z.string(),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low']).default('High'),
  customTags: z.array(z.string()).optional()
}).strict();

export type RunTestInput = z.infer<typeof runTestInputSchema>;
export type GenerateTestInput = z.infer<typeof generateTestInputSchema>;
export type AnalyzeFailureInput = z.infer<typeof analyzeFailureInputSchema>;
export type CreateBugInput = z.infer<typeof createBugInputSchema>;
```

### TestRunner (src/core/test-runner.ts)
```typescript
import { spawn } from 'child_process';
import * as path from 'path';
import { logger } from '../utils/logger';

export class TestRunner {
  async run(testFile: string, browser: string = 'chromium', timeout: number = 30000) {
    return new Promise((resolve, reject) => {
      const child = spawn('npx', [
        'playwright', 'test',
        testFile,
        '--project=' + browser
      ], {
        stdio: 'pipe',
        timeout
      });

      let stdout = '';
      let stderr = '';

      child.stdout?.on('data', (data) => {
        stdout += data.toString();
      });

      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        const passed = (stdout.match(/passed/g) || []).length;
        const failed = (stdout.match(/failed/g) || []).length;

        resolve({
          status: code === 0 ? 'success' : 'failed',
          passed,
          failed,
          duration: 0,
          logs: stdout,
          error: stderr || undefined
        });
      });

      child.on('error', (error) => {
        reject(new Error(`Failed to run test: ${error.message}`));
      });
    });
  }
}

export const testRunner = new TestRunner();
```

### TestGenerator (src/core/test-generator.ts)
```typescript
import * as fs from 'fs';
import * as path from 'path';
import { logger } from '../utils/logger';

export class TestGenerator {
  async generate(userStory: string, criteria: string[], usePageObject: boolean = true) {
    // Template for simple test
    const testCode = `
import { test, expect, Page } from '@playwright/test';

test.describe('${userStory}', () => {
  let page: Page;

  test.beforeEach(async ({ browser }) => {
    page = await browser.newPage();
  });

  test.afterEach(async () => {
    await page.close();
  });

  ${criteria.map((criterion, i) => `
  test('${criterion}', async () => {
    await page.goto('https://example.com');
    // TODO: Implement test for: ${criterion}
  });
  `).join('\n')}
});
`;

    const fileName = userStory.toLowerCase().replace(/\s+/g, '-') + '.spec.ts';
    const filePath = path.join('tests', 'generated', fileName);

    // Ensure directory exists
    if (!fs.existsSync(path.dirname(filePath))) {
      fs.mkdirSync(path.dirname(filePath), { recursive: true });
    }

    fs.writeFileSync(filePath, testCode);
    logger.info('test_generated', { filePath, criteria: criteria.length });

    return { filePath, code: testCode, confidence: 75 };
  }
}

export const testGenerator = new TestGenerator();
```

---

## 🛠️ PHASE 3: TOOL IMPLEMENTATION (Days 6-10) - 40 hours

### Tool Handler Template
```typescript
// src/tools/run-test.ts
import { Tool } from '@modelcontextprotocol/sdk/types';
import { runTestInputSchema } from '../schemas/tool-inputs';
import { testRunner } from '../core/test-runner';
import { logger } from '../utils/logger';

export function createRunTestTool(): Tool {
  return {
    name: 'run_test',
    description: 'Execute Playwright tests',
    inputSchema: {
      type: 'object',
      properties: {
        testFile: { type: 'string', description: 'Path to test file' },
        browser: { type: 'string', enum: ['chromium', 'firefox', 'webkit'] },
        timeout: { type: 'number', description: 'Timeout in ms' }
      },
      required: ['testFile']
    }
  };
}

export async function handleRunTest(input: unknown) {
  try {
    const validated = runTestInputSchema.parse(input);
    logger.info('run_test_start', validated);

    const result = await testRunner.run(
      validated.testFile,
      validated.browser,
      validated.timeout
    );

    logger.info('run_test_complete', { testFile: validated.testFile, ...result });
    return result;
  } catch (error) {
    logger.error('run_test_error', {}, error as Error);
    return { status: 'error', error: (error as Error).message };
  }
}
```

### Implement All 10 Tools
Follow the template above for:
- run_suite
- generate_test
- analyze_failure
- create_page_object
- suggest_locator
- summarize_results
- get_test_data
- read_trace
- create_bug (see AZURE_DEVOPS_INTEGRATION.md)

---

## 🖥️ PHASE 4: SERVER SETUP (Days 11-15) - 40 hours

### Server Implementation (src/server.ts)
```typescript
import { Server } from '@modelcontextprotocol/sdk/server/stdio';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio';
import { createRunTestTool, handleRunTest } from './tools/run-test';
import { createGenerateTestTool, handleGenerateTest } from './tools/generate-test';
// ... import other tools

const server = new Server({
  name: 'mcp-playwright',
  version: '2.0.0'
});

// Register all tools
server.setRequestHandler('tools/list', async () => {
  return {
    tools: [
      createRunTestTool(),
      createGenerateTestTool(),
      // ... other tools
    ]
  };
});

server.setRequestHandler('tools/call', async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case 'run_test':
      return { content: [{ type: 'text', text: JSON.stringify(await handleRunTest(args)) }] };
    case 'generate_test':
      return { content: [{ type: 'text', text: JSON.stringify(await handleGenerateTest(args)) }] };
    // ... other tools
    default:
      return { content: [{ type: 'text', text: JSON.stringify({ error: 'Unknown tool' }) }] };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('MCP Playwright server running on stdio');
}

main().catch(console.error);
```

---

## 🧪 PHASE 5: TESTING (Days 16-20) - 40 hours

### Unit Tests (tests/unit/test-runner.test.ts)
```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { TestRunner } from '../../src/core/test-runner';

describe('TestRunner', () => {
  let runner: TestRunner;

  beforeEach(() => {
    runner = new TestRunner();
  });

  it('should validate test file paths', async () => {
    // Test validation logic
    expect(() => {
      runner.validatePath('../../../etc/passwd');
    }).toThrow('Path traversal');
  });

  it('should parse Playwright output', async () => {
    const output = '✓ Test 1 (1.2s)\n✓ Test 2 (0.8s)\n2 passed (2s)';
    const result = runner.parseOutput(output);
    
    expect(result.passed).toBe(2);
    expect(result.failed).toBe(0);
  });
});
```

### Integration Tests (tests/integration/tools.test.ts)
```typescript
import { describe, it, expect } from 'vitest';
import { handleRunTest } from '../../src/tools/run-test';
import { handleGenerateTest } from '../../src/tools/generate-test';

describe('Tool Integration', () => {
  it('should run test successfully', async () => {
    const result = await handleRunTest({
      testFile: 'tests/example.spec.ts',
      browser: 'chromium'
    });

    expect(result.status).toBe('success');
    expect(result.passed).toBeGreaterThanOrEqual(0);
  });

  it('should generate test from story', async () => {
    const result = await handleGenerateTest({
      userStory: 'User login functionality',
      acceptanceCriteria: ['User can login with valid credentials']
    });

    expect(result.filePath).toBeDefined();
    expect(result.filePath).toContain('.spec.ts');
  });
});
```

---

## ✅ IMPLEMENTATION CHECKLIST

### Phase 1
- [ ] Folder structure created
- [ ] npm initialized
- [ ] TypeScript configured
- [ ] Scripts added to package.json

### Phase 2
- [ ] Logger implemented
- [ ] Zod schemas defined
- [ ] TestRunner working
- [ ] TestGenerator working
- [ ] Error types defined

### Phase 3
- [ ] All 10 tools scaffolded
- [ ] Tool handlers implemented
- [ ] Input validation working
- [ ] Error handling in place

### Phase 4
- [ ] Server.ts created
- [ ] All tools registered
- [ ] Tool dispatch working
- [ ] Server responds to requests

### Phase 5
- [ ] Unit tests (80%+ coverage)
- [ ] Integration tests (all tools)
- [ ] All tests passing
- [ ] Ready for deployment

---

## 🚀 BUILD & TEST COMMANDS

```bash
# Build
npm run build

# Run tests
npm run test:unit          # Unit tests
npm run test:integration   # Integration tests
npm test                   # All tests

# Type check
npm run type-check

# Development server
npm run dev

# Production server
npm start
```

---

## 📦 DEPENDENCIES TO INSTALL

```bash
npm install --save-dev \
  typescript \
  ts-node \
  @types/node \
  vitest \
  eslint \
  prettier \
  @typescript-eslint/parser \
  @typescript-eslint/eslint-plugin

npm install \
  @modelcontextprotocol/sdk \
  zod \
  playwright \
  winston \
  express
```

---

## 🎯 NEXT STEPS

After completing all 5 phases:

1. **Security Review** → Review DEVOPS_GUIDE.md security section
2. **Deploy** → Follow CI_CD configuration
3. **Monitor** → Set up monitoring (see QA_OPERATIONS_GUIDE.md)
4. **Integrate Azure DevOps** → Follow AZURE_DEVOPS_INTEGRATION.md
5. **Production Launch** → Deploy with high confidence

**Current Status**: Choose your starting phase above and begin coding!

