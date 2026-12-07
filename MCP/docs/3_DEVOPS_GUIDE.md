# MCP Playwright Automation Server
## DevOps & Security Guide

**Version**: 2.0.0 | **Topics**: Security, Scalability, CI/CD, Deployment

---

## 🔐 SECURITY BEST PRACTICES

### Input Validation
```typescript
// Always validate inputs with Zod (strict mode)
const schema = z.object({
  testFile: z.string()
    .refine(val => val.endsWith('.spec.ts'), "Invalid format")
    .refine(val => !val.includes('..'), "Path traversal blocked"),
}).strict();  // ← Rejects unknown properties

// Safe command execution
spawn('npx', ['playwright', 'test', testFile], { shell: false });
```

### Secret Management
```bash
# .env (NEVER commit!)
AZURE_DEVOPS_TOKEN=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
AZURE_DEVOPS_ORG_URL=https://dev.azure.com/your-org
DATABASE_URL=postgresql://user:password@host:5432/db

# Access in code
const token = process.env.AZURE_DEVOPS_TOKEN;
if (!token) throw new Error('Missing AZURE_DEVOPS_TOKEN');

# Production: Use Azure Key Vault / AWS Secrets Manager
az keyvault secret set --vault-name myVault --name AZURE_DEVOPS_TOKEN --value $TOKEN
```

### File System Security
```typescript
// Whitelist approach - only allow tests/ folder
const ALLOWED_PATHS = { tests: 'tests/' };

function validatePath(userPath: string): boolean {
  const resolved = path.resolve(userPath);
  const allowed = path.resolve(ALLOWED_PATHS.tests);
  
  // Path must be within allowed directory
  return resolved.startsWith(allowed) && !resolved.includes('..');
}

// Size limits
if (content.length > 1024 * 1024) {  // 1MB limit
  throw new Error('File exceeds size limit');
}
```

### Sensitive Data Filtering
```typescript
function sanitizeForLogging(data: any): any {
  const sensitiveKeys = ['token', 'password', 'secret', 'apiKey'];
  
  if (typeof data === 'object') {
    return Object.entries(data).reduce((acc, [key, value]) => {
      acc[key] = sensitiveKeys.includes(key) ? '[REDACTED]' : value;
      return acc;
    }, {} as any);
  }
  
  return data
    .replace(/Bearer\s+[^\s]+/g, 'Bearer [REDACTED]')
    .replace(/token=[^\s&]+/g, 'token=[REDACTED]');
}
```

---

## 📈 SCALABILITY PATTERNS

### Browser Connection Pooling
```typescript
class BrowserPool {
  private pools = {
    chromium: { available: [], inUse: new Set(), maxSize: 5 },
    firefox: { available: [], inUse: new Set(), maxSize: 3 },
    webkit: { available: [], inUse: new Set(), maxSize: 2 }
  };

  async acquire(browserType: string): Promise<Browser> {
    const pool = this.pools[browserType];

    // Reuse existing
    if (pool.available.length > 0) {
      const browser = pool.available.pop()!;
      pool.inUse.add(browser);
      return browser;
    }

    // Create new if under limit
    if (pool.inUse.size < pool.maxSize) {
      const browser = await this.createBrowser(browserType);
      pool.inUse.add(browser);
      return browser;
    }

    // Wait for available (timeout 30s)
    return new Promise((resolve, reject) => {
      const timeout = setTimeout(
        () => reject(new Error('Browser pool timeout')),
        30000
      );

      const check = setInterval(() => {
        if (pool.available.length > 0) {
          clearInterval(check);
          clearTimeout(timeout);
          const browser = pool.available.pop()!;
          pool.inUse.add(browser);
          resolve(browser);
        }
      }, 100);
    });
  }

  async release(browser: Browser, browserType: string) {
    const pool = this.pools[browserType];
    pool.inUse.delete(browser);
    pool.available.push(browser);
  }
}
```

### Multi-Level Caching
```typescript
class CacheManager {
  private memoryCache = new Map<string, { value: any; expiry: number }>();
  private redis = redis.createClient();

  async get<T>(key: string): Promise<T | null> {
    // Check memory (5 min TTL)
    const cached = this.memoryCache.get(key);
    if (cached && cached.expiry > Date.now()) {
      return cached.value as T;
    }

    // Check Redis (24h TTL)
    const redisValue = await this.redis.get(key);
    if (redisValue) {
      const value = JSON.parse(redisValue);
      this.memoryCache.set(key, {
        value,
        expiry: Date.now() + 5 * 60 * 1000
      });
      return value;
    }

    return null;
  }

  async set<T>(key: string, value: T, ttlSeconds: number) {
    // Memory cache: min of ttl and 5 min
    this.memoryCache.set(key, {
      value,
      expiry: Date.now() + Math.min(ttlSeconds, 5 * 60) * 1000
    });

    // Redis cache: full ttl
    await this.redis.setEx(key, ttlSeconds, JSON.stringify(value));
  }
}
```

### Database Optimization
```sql
-- Add indexes for frequently queried fields
CREATE INDEX idx_test_executions_test_file_created 
ON test_executions(test_file, created_at DESC);

CREATE INDEX idx_test_executions_status 
ON test_executions(status) WHERE status != 'completed';

-- Connection pooling
const pool = new Pool({
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 2000,
  statement_timeout: 30000
});

-- Query optimization
SELECT * FROM test_executions 
WHERE test_file = $1 
ORDER BY created_at DESC 
LIMIT 100;
```

---

## 🚀 CI/CD PIPELINE (GitHub Actions)

### .github/workflows/ci-cd.yml
```yaml
name: CI/CD Pipeline

on:
  push: { branches: [main, develop] }
  pull_request: { branches: [main, develop] }

env:
  REGISTRY: ghcr.io
  IMAGE_NAME: ${{ github.repository }}/mcp-playwright

jobs:
  lint:
    name: Lint & Type Check
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: npm ci && npm run lint && npm run type-check

  test:
    name: Tests
    runs-on: ubuntu-latest
    needs: lint
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with: { node-version: '20', cache: 'npm' }
      - run: npm ci
      - run: npx playwright install --with-deps chromium
      - run: npm run test:unit
      - run: npm run test:integration
      - uses: codecov/codecov-action@v3
        with: { files: ./coverage/coverage-final.json }

  security:
    name: Security Scan
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - run: npm audit --production || true

  docker:
    name: Build & Push Docker
    runs-on: ubuntu-latest
    needs: [lint, test, security]
    if: github.ref == 'refs/heads/main'
    permissions:
      contents: read
      packages: write
    steps:
      - uses: actions/checkout@v4
      - uses: docker/setup-buildx-action@v2
      - uses: docker/login-action@v2
        with:
          registry: ${{ env.REGISTRY }}
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v4
        with:
          context: .
          push: true
          tags: ${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy-staging:
    name: Deploy to Staging
    runs-on: ubuntu-latest
    needs: docker
    environment: staging
    steps:
      - run: |
          kubectl set image deployment/mcp-playwright \
            mcp-playwright=${{ env.REGISTRY }}/${{ env.IMAGE_NAME }}:${{ github.sha }} \
            --namespace=staging
          kubectl rollout status deployment/mcp-playwright --namespace=staging --timeout=5m
```

---

## 🐳 DOCKER CONFIGURATION

### Dockerfile
```dockerfile
# Multi-stage build
FROM node:20-alpine AS builder

WORKDIR /app
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

COPY . .
RUN npm run build && npm run test:unit

# Runtime stage
FROM node:20-alpine

WORKDIR /app
RUN apk add --no-cache chromium firefox

RUN addgroup -g 1001 -S nodejs && adduser -S nodejs -u 1001

COPY --from=builder --chown=nodejs:nodejs /app/node_modules ./node_modules
COPY --from=builder --chown=nodejs:nodejs /app/dist ./dist
COPY --from=builder --chown=nodejs:nodejs /app/package*.json ./

HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/health', (r) => {if (r.statusCode !== 200) throw new Error(r.statusCode)})"

USER nodejs
EXPOSE 3000

CMD ["node", "dist/server.js"]
```

### docker-compose.yml
```yaml
version: '3.8'

services:
  mcp-server:
    build: .
    ports: ["3000:3000"]
    environment:
      AZURE_DEVOPS_ORG_URL: ${AZURE_DEVOPS_ORG_URL}
      AZURE_DEVOPS_TOKEN: ${AZURE_DEVOPS_TOKEN}
      DATABASE_URL: postgresql://postgres:password@postgres:5432/mcp
    depends_on: [postgres, redis]

  postgres:
    image: postgres:15
    environment: { POSTGRES_PASSWORD: password }
    volumes: [postgres_data:/var/lib/postgresql/data]
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

volumes:
  postgres_data:
```

---

## ☸️ KUBERNETES DEPLOYMENT

### k8s/deployment.yaml
```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: mcp-playwright
  namespace: mcp-playground
spec:
  replicas: 3
  strategy:
    type: RollingUpdate
    rollingUpdate: { maxSurge: 1, maxUnavailable: 0 }
  selector:
    matchLabels: { app: mcp-playwright }
  template:
    metadata:
      labels: { app: mcp-playwright }
    spec:
      containers:
      - name: mcp-playwright
        image: ghcr.io/your-org/mcp-playwright:latest
        imagePullPolicy: Always
        ports:
        - name: http
          containerPort: 3000
        envFrom:
        - configMapRef:
            name: mcp-config
        - secretRef:
            name: mcp-secrets
        resources:
          requests: { memory: "512Mi", cpu: "250m" }
          limits: { memory: "2Gi", cpu: "1000m" }
        livenessProbe:
          httpGet: { path: /health, port: http }
          initialDelaySeconds: 30
          periodSeconds: 10
        readinessProbe:
          httpGet: { path: /ready, port: http }
          initialDelaySeconds: 10
          periodSeconds: 5

---
apiVersion: v1
kind: Service
metadata:
  name: mcp-playwright
  namespace: mcp-playground
spec:
  type: LoadBalancer
  selector: { app: mcp-playwright }
  ports:
  - name: http
    port: 80
    targetPort: http

---
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: mcp-playwright-hpa
  namespace: mcp-playground
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: mcp-playwright
  minReplicas: 3
  maxReplicas: 10
  metrics:
  - type: Resource
    resource:
      name: cpu
      target: { type: Utilization, averageUtilization: 70 }
  - type: Resource
    resource:
      name: memory
      target: { type: Utilization, averageUtilization: 80 }
```

---

## 🔄 PRODUCTION CHECKLIST

**Security**:
- [ ] All inputs validated with Zod
- [ ] No hardcoded secrets
- [ ] Secrets in environment variables
- [ ] Path traversal prevention
- [ ] Rate limiting configured

**Scalability**:
- [ ] Browser pool configured (5/3/2)
- [ ] Caching strategy implemented
- [ ] Database indexes created
- [ ] Connection pooling enabled
- [ ] Load balancer configured

**Deployment**:
- [ ] Docker image building
- [ ] Kubernetes manifests ready
- [ ] CI/CD pipeline functional
- [ ] Health checks in place
- [ ] Monitoring configured

**Availability**:
- [ ] Automatic rollback configured
- [ ] Backups scheduled
- [ ] Disaster recovery tested
- [ ] Incident runbook documented

---

## 🔧 TROUBLESHOOTING

| Issue | Solution |
|-------|----------|
| **Browser pool timeout** | Increase maxSize or implement queue |
| **Memory leak** | Check cleanup in finally blocks |
| **High CPU** | Profile with Node profiler, optimize queries |
| **Slow tests** | Check browser pool reuse, caching |
| **Database errors** | Increase connection pool, check timeouts |
| **Deployment fails** | Check Docker build, secrets configured |

---

## 📞 NEXT STEPS

1. **Implement Security** → Apply patterns above
2. **Configure Deployment** → Use Docker & Kubernetes YAML
3. **Set up CI/CD** → Follow GitHub Actions workflow
4. **Monitor** → See QA_OPERATIONS_GUIDE.md
5. **Launch** → Deploy to production with confidence

**Current Status**: Review security checklist and implement patterns!

