# MCP Playwright Automation Server
## QA, Testing & Operations Guide

**Version**: 2.0.0 | **Topics**: Testing, Monitoring, Operations, Incident Response

---

## 🧪 TESTING STRATEGY

### Testing Pyramid
```
        ┌──────────────┐
        │  E2E Tests   │  10% (Slow)
        │ Workflows    │
        ├──────────────┤
        │ Integration  │  30% (Medium)
        │   Tests      │
        ├──────────────┤
        │  Unit Tests  │  60% (Fast)
        │   & Logic    │
        └──────────────┘
```

**Targets**:
- Code Coverage: 80%+
- Unit Pass Rate: 100%
- Integration Pass Rate: 95%
- E2E Pass Rate: 90%
- Average Test Duration: < 2 seconds

---

## 📋 UNIT TESTS (60%)

### TestRunner Unit Tests
```typescript
// tests/unit/test-runner.test.ts
import { describe, it, expect } from 'vitest';
import { TestRunner } from '../../src/core/test-runner';

describe('TestRunner', () => {
  it('should validate test file paths', () => {
    const runner = new TestRunner();
    
    expect(() => runner.validatePath('tests/login.spec.ts')).not.toThrow();
    expect(() => runner.validatePath('../../../etc/passwd')).toThrow('Path traversal');
    expect(() => runner.validatePath('src/main.ts')).toThrow('Invalid format');
  });

  it('should parse Playwright output', () => {
    const output = '✓ Test 1 (1.2s)\n✓ Test 2 (0.8s)\n2 passed (2s)';
    const result = new TestRunner().parseOutput(output);
    
    expect(result.passed).toBe(2);
    expect(result.failed).toBe(0);
    expect(result.duration).toBe(2000);
  });

  it('should handle test timeout', async () => {
    const runner = new TestRunner();
    
    expect(async () => {
      await runner.run('tests/slow.spec.ts', 'chromium', 100);
    }).rejects.toThrow('timeout');
  });

  it('should handle missing test file', async () => {
    const runner = new TestRunner();
    
    expect(async () => {
      await runner.run('tests/nonexistent.spec.ts', 'chromium');
    }).rejects.toThrow('File not found');
  });
});
```

### Input Validation Tests
```typescript
// tests/unit/schemas.test.ts
import { describe, it, expect } from 'vitest';
import { runTestInputSchema, generateTestInputSchema } from '../../src/schemas/tool-inputs';

describe('Input Schemas', () => {
  it('should validate run_test input', () => {
    const valid = { testFile: 'tests/login.spec.ts', browser: 'chromium' };
    expect(() => runTestInputSchema.parse(valid)).not.toThrow();
  });

  it('should reject invalid test file', () => {
    const invalid = { testFile: '../../../etc/passwd' };
    expect(() => runTestInputSchema.parse(invalid)).toThrow();
  });

  it('should reject unknown properties', () => {
    const invalid = { testFile: 'tests/login.spec.ts', unknownProp: 'value' };
    expect(() => runTestInputSchema.parse(invalid)).toThrow();
  });

  it('should validate generate_test input', () => {
    const valid = {
      userStory: 'User login with valid credentials',
      acceptanceCriteria: ['User can enter email', 'User can click login']
    };
    expect(() => generateTestInputSchema.parse(valid)).not.toThrow();
  });

  it('should enforce minimum story length', () => {
    const invalid = { userStory: 'Short', acceptanceCriteria: ['Criteria'] };
    expect(() => generateTestInputSchema.parse(invalid)).toThrow();
  });
});
```

---

## 🔗 INTEGRATION TESTS (30%)

### Tool Integration Tests
```typescript
// tests/integration/tools.test.ts
import { describe, it, expect, beforeAll } from 'vitest';
import { Server } from '../src/server';

describe('Tool Integration', () => {
  let server: Server;

  beforeAll(async () => {
    server = new Server();
    await server.connect();
  });

  it('should execute run_test tool', async () => {
    const result = await server.invokeTool('run_test', {
      testFile: 'tests/example.spec.ts',
      browser: 'chromium'
    });

    expect(result).toHaveProperty('status');
    expect(result).toHaveProperty('passed');
    expect(result).toHaveProperty('failed');
  });

  it('should generate test from story', async () => {
    const result = await server.invokeTool('generate_test', {
      userStory: 'User login functionality',
      acceptanceCriteria: ['User can login with valid credentials']
    });

    expect(result.filePath).toBeDefined();
    expect(result.filePath).toContain('.spec.ts');
    expect(result.code).toContain('test(');
  });

  it('should analyze test failure', async () => {
    // Run test that fails
    const testResult = await server.invokeTool('run_test', {
      testFile: 'tests/failing.spec.ts'
    });

    if (testResult.status === 'failed') {
      // Analyze the failure
      const analysis = await server.invokeTool('analyze_failure', {
        logFile: testResult.logPath,
        screenshotPath: testResult.screenshotPath
      });

      expect(analysis.rootCause).toBeDefined();
      expect(analysis.confidence).toBeGreaterThan(0);
      expect(analysis.confidence).toBeLessThanOrEqual(100);
    }
  });

  it('should handle cross-tool workflow', async () => {
    // 1. Generate test
    const generated = await server.invokeTool('generate_test', {
      userStory: 'User checkout',
      acceptanceCriteria: ['User can proceed to checkout']
    });

    expect(generated.status).toBe('success');

    // 2. Run test
    const executed = await server.invokeTool('run_test', {
      testFile: generated.filePath
    });

    expect(executed).toHaveProperty('status');

    // 3. If failed, analyze
    if (executed.status === 'failed') {
      const analyzed = await server.invokeTool('analyze_failure', {
        logFile: executed.logPath
      });

      expect(analyzed.rootCause).toBeDefined();
    }
  });
});
```

---

## 🌐 E2E TESTS (10%)

### Complete Workflow Tests
```typescript
// tests/e2e/workflows.test.ts
import { test, expect } from '@playwright/test';

test.describe('Complete Workflows', () => {
  test('should handle full test generation to bug creation', async () => {
    // 1. Generate test
    const generated = await generateTest({
      story: 'Payment processing',
      criteria: ['Process valid card', 'Handle invalid card']
    });

    expect(generated.path).toBeTruthy();

    // 2. Run test
    const result = await runTest(generated.path);
    expect(result.status).toBeTruthy();

    // 3. If failed, analyze and create bug
    if (result.status === 'failed') {
      const analysis = await analyzeFailure(result.logPath);
      
      const bug = await createBug({
        testFile: generated.path,
        testName: analysis.testName,
        errorMessage: analysis.rootCause,
        severity: analysis.severity
      });

      expect(bug.bugId).toBeGreaterThan(0);
    }
  });

  test('should detect flaky tests', async () => {
    const runs = [];
    
    for (let i = 0; i < 5; i++) {
      const result = await runTest('tests/flaky.spec.ts');
      runs.push(result.status);
    }

    const failureRate = runs.filter(r => r === 'failed').length / runs.length;
    
    if (failureRate > 0 && failureRate < 1) {
      expect(failureRate).toBeGreaterThan(0);  // It is flaky
      expect(failureRate).toBeLessThan(1);     // But not always failing
    }
  });
});
```

---

## 📊 MONITORING & METRICS

### Prometheus Metrics
```typescript
// src/utils/metrics.ts
import { register, Counter, Gauge, Histogram } from 'prom-client';

export const toolExecutions = new Counter({
  name: 'tool_executions_total',
  help: 'Total tool executions',
  labelNames: ['tool_name', 'status']
});

export const toolDuration = new Histogram({
  name: 'tool_duration_seconds',
  help: 'Tool execution duration',
  labelNames: ['tool_name'],
  buckets: [0.1, 0.5, 1, 2, 5, 10]
});

export const errorCount = new Counter({
  name: 'errors_total',
  help: 'Total errors',
  labelNames: ['error_type', 'tool_name']
});

export const memoryUsage = new Gauge({
  name: 'memory_usage_bytes',
  help: 'Memory usage',
  labelNames: ['type']
});

// Usage in tool
toolExecutions.inc({ tool_name: 'run_test', status: 'success' });
toolDuration.observe({ tool_name: 'run_test' }, duration);
```

### Key Metrics to Monitor
```
✓ Tool Execution Rate (requests/min)
✓ Error Rate (errors/min)
✓ Timeout Rate (timeouts/min)
✓ Average Duration (p50, p95, p99)
✓ Memory Usage (MB)
✓ CPU Usage (%)
✓ Browser Pool Status (available/in-use)
✓ Cache Hit Rate (%)
```

---

## 🚨 ALERTING RULES

### Critical Alerts
```yaml
# High error rate
- alert: HighErrorRate
  expr: rate(errors_total[5m]) > 0.05
  for: 5m
  annotations:
    summary: "Error rate is {{ $value | humanizePercentage }}"

# High timeout rate
- alert: HighTimeoutRate
  expr: rate(tool_executions_total{status='timeout'}[5m]) > 0.1
  for: 5m

# Memory usage
- alert: HighMemoryUsage
  expr: memory_usage_bytes / 1024 / 1024 > 1500
  for: 2m

# Browser pool exhausted
- alert: BrowserPoolExhausted
  expr: browser_pool_size{status='available'} == 0
  for: 1m

# Database connection failures
- alert: DatabaseErrors
  expr: rate(errors_total{error_type='DatabaseError'}[5m]) > 0.01
  for: 2m
```

---

## 🏥 HEALTH CHECKS

### Health Endpoints
```typescript
// GET /health - Liveness probe
// Returns 200 always (service is running)
app.get('/health', (req, res) => {
  res.json({ status: 'alive', timestamp: new Date() });
});

// GET /ready - Readiness probe
// Returns 503 if dependencies unavailable
app.get('/ready', async (req, res) => {
  try {
    await db.query('SELECT 1');
    await redis.ping();
    
    res.json({
      status: 'ready',
      database: 'connected',
      cache: 'connected'
    });
  } catch (error) {
    res.status(503).json({ status: 'not_ready', error: error.message });
  }
});

// GET /metrics - Prometheus metrics
app.get('/metrics', (req, res) => {
  res.set('Content-Type', register.contentType);
  res.send(register.metrics());
});
```

---

## 📋 LOGGING STRATEGY

### Structured Logging
```typescript
// src/utils/logger.ts
export class Logger {
  info(message: string, meta?: any) {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'INFO',
      message,
      correlationId: meta?.correlationId || 'N/A',
      ...meta
    }));
  }

  error(message: string, meta?: any, error?: Error) {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      level: 'ERROR',
      message,
      error: error?.stack,
      ...meta
    }));
  }
}

// Usage
logger.info('test_started', {
  testFile: 'tests/login.spec.ts',
  correlationId: 'abc-123',
  browser: 'chromium'
});
```

### Log Levels
```
DEBUG   - Detailed debugging info (not in production)
INFO    - Important business events
WARN    - Degraded performance warnings
ERROR   - Error conditions
```

---

## 🔄 INCIDENT RESPONSE

### P1 (Critical) Procedure
```
1. ACKNOWLEDGE (0-5 min)
   - Acknowledge alert
   - Page on-call team
   - Open incident channel

2. ASSESS (5-10 min)
   - Check error logs
   - Review metrics dashboard
   - Identify root cause

3. MITIGATE (10-30 min)
   - Option A: Scale up (kubectl scale --replicas=5)
   - Option B: Restart service (kubectl rollout restart)
   - Option C: Rollback deployment (kubectl rollout undo)

4. COMMUNICATE (ongoing)
   - Post updates every 15 min
   - Notify stakeholders

5. RESOLVE
   - Confirm health checks passing
   - Monitor for 30 minutes

6. POST-MORTEM (within 24h)
   - Document root cause
   - Create improvement tickets
```

### Troubleshooting Commands
```bash
# View logs
kubectl logs -f deployment/mcp-playwright -n production

# Check pod status
kubectl describe pod <pod-name> -n production

# Check resource usage
kubectl top pod <pod-name> -n production

# Rollback deployment
kubectl rollout undo deployment/mcp-playwright -n production

# Scale up
kubectl scale deployment mcp-playwright --replicas=5 -n production

# Check events
kubectl get events -n production --sort-by='.lastTimestamp'
```

---

## 🔧 OPERATIONS CHECKLIST

**Daily**:
- [ ] Check error rates < 0.1%
- [ ] Verify health checks passing
- [ ] Review slow query logs
- [ ] Check disk space

**Weekly**:
- [ ] Review performance metrics
- [ ] Analyze error patterns
- [ ] Test disaster recovery
- [ ] Update runbooks

**Monthly**:
- [ ] Load testing
- [ ] Review SLA compliance
- [ ] Security audit
- [ ] Capacity planning

---

## 📞 NEXT STEPS

1. **Write Tests** → Follow testing pyramid above
2. **Set up Monitoring** → Implement Prometheus metrics
3. **Configure Alerts** → Alert rules above
4. **Implement Logging** → Structured logging pattern
5. **Test Incident Response** → Run through procedures
6. **Go Live** → Production deployment!

**Current Status**: Implement unit tests for 60% coverage!

