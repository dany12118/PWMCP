# Azure DevOps Integration Guide

**Version**: 2.0.0

---

## 🔗 AZURE DEVOPS INTEGRATION ARCHITECTURE

### 1. Overview

The MCP server integrates with Azure DevOps to:
- **Create bugs** from test failures with screenshots and traces
- **Link test results** to work items
- **Update test cases** with execution history
- **Post build notifications** to work item discussions
- **Track flaky tests** as separate issues

```
Test Execution Flow:
  Test Fails
    ↓
  Capture Screenshot & Trace
    ↓
  Analyze Failure
    ↓
  Create Bug in Azure DevOps
    ↓
  Link to Test Case
    ↓
  Notify Team
```

---

## 🛠️ SETUP & CONFIGURATION

### Step 1: Create Azure DevOps Personal Access Token (PAT)

**In Azure DevOps Portal**:
1. Go to `https://dev.azure.com/{organization}/_usersettings/tokens`
2. Click **New Token**
3. Configure:
   - **Name**: `MCP Server Integration`
   - **Organization**: Select your org
   - **Expiration**: 1 year (or longer)
   - **Scopes**:
     ```
     ✓ Work Items (Read & Write)
     ✓ Code (Read)
     ✓ Build (Read)
     ✓ Release (Read)
     ✓ Test Management (Read & Write)
     ```
4. Copy the token (only shown once!)

### Step 2: Configure Environment Variables

```bash
# .env.production
AZURE_DEVOPS_ORG_URL=https://dev.azure.com/your-org
AZURE_DEVOPS_PROJECT=your-project-name
AZURE_DEVOPS_TEAM=your-team-name
AZURE_DEVOPS_TOKEN=your_pat_token_here

# Optional: Artifact storage
AZURE_STORAGE_ACCOUNT=mystorageaccount
AZURE_STORAGE_CONTAINER=test-artifacts
AZURE_STORAGE_CONNECTION_STRING=...

# Alert channels
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
TEAMS_WEBHOOK_URL=https://outlook.webhook.office.com/...
```

### Step 3: Verify Connectivity

```typescript
// test-connection.ts
import { AzureDevOpsClient } from './src/integrations/azure-devops';

async function testConnection() {
  const client = new AzureDevOpsClient({
    orgUrl: process.env.AZURE_DEVOPS_ORG_URL,
    token: process.env.AZURE_DEVOPS_TOKEN,
    project: process.env.AZURE_DEVOPS_PROJECT
  });

  try {
    const projects = await client.listProjects();
    console.log('✓ Connected to Azure DevOps');
    console.log('Projects:', projects);
  } catch (error) {
    console.error('✗ Connection failed:', error.message);
    process.exit(1);
  }
}

testConnection();
```

---

## 📋 AZURE DEVOPS CLIENT IMPLEMENTATION

### Complete AzureDevOpsClient Class

```typescript
// src/integrations/azure-devops.ts

import { z } from 'zod';
import { logger } from '../utils/logger';

export interface AzureDevOpsConfig {
  orgUrl: string;
  token: string;
  project: string;
}

export interface WorkItemData {
  id: number;
  title: string;
  description: string;
  priority?: number;
  severity?: string;
  assignedTo?: string;
  area?: string;
  iteration?: string;
  tags?: string[];
  attachments?: {
    fileName: string;
    content: Buffer;
    mediaType: string;
  }[];
}

export class AzureDevOpsClient {
  private readonly orgUrl: string;
  private readonly token: string;
  private readonly project: string;
  private readonly apiVersion = '7.1-preview.3';
  private readonly baseUrl: string;

  constructor(config: AzureDevOpsConfig) {
    this.orgUrl = config.orgUrl.replace(/\/$/, '');
    this.token = config.token;
    this.project = config.project;
    this.baseUrl = `${this.orgUrl}/${this.project}/_apis`;

    logger.info('azure_devops_client_init', {
      orgUrl: this.orgUrl,
      project: this.project
    });
  }

  /**
   * Create authentication header with PAT
   */
  private getAuthHeader(): Record<string, string> {
    const encoded = Buffer.from(`:${this.token}`).toString('base64');
    return {
      'Authorization': `Basic ${encoded}`,
      'Content-Type': 'application/json',
      'User-Agent': 'MCP-Playwright-Server/2.0'
    };
  }

  /**
   * Make authenticated HTTP request to Azure DevOps API
   */
  private async makeRequest<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}?api-version=${this.apiVersion}`;

    logger.debug('azure_devops_request', { url, method: options.method });

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          ...this.getAuthHeader(),
          ...options.headers
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        logger.error('azure_devops_error', {
          status: response.status,
          statusText: response.statusText,
          error: errorText
        });

        throw new Error(
          `Azure DevOps API error: ${response.status} ${response.statusText}`
        );
      }

      return response.json() as Promise<T>;
    } catch (error) {
      logger.error('azure_devops_request_failed', {
        endpoint,
        error: error instanceof Error ? error.message : String(error)
      });
      throw error;
    }
  }

  /**
   * List all projects in the organization
   */
  async listProjects() {
    return this.makeRequest('/projects', {
      method: 'GET'
    });
  }

  /**
   * Create a bug work item with comprehensive details
   */
  async createBug(data: WorkItemData): Promise<{ id: number; url: string }> {
    // Validate input
    if (!data.title || !data.description) {
      throw new Error('Title and description are required');
    }

    const workItemFields = {
      'System.Title': data.title,
      'System.Description': data.description,
      'System.State': 'New',
      'System.Reason': 'New',
      'System.WorkItemType': 'Bug',
      ...(data.priority && { 'Microsoft.VSTS.Common.Priority': data.priority }),
      ...(data.severity && { 'Microsoft.VSTS.Common.Severity': data.severity }),
      ...(data.assignedTo && { 'System.AssignedTo': data.assignedTo }),
      ...(data.area && { 'System.AreaPath': `${this.project}\\${data.area}` }),
      ...(data.iteration && { 'System.IterationPath': `${this.project}\\${data.iteration}` }),
      ...(data.tags && { 'System.Tags': data.tags.join(';') })
    };

    // Create JSON Patch document
    const patchDocument = Object.entries(workItemFields).map(([op, value]) => ({
      op: 'add',
      path: `/fields/${op}`,
      value
    }));

    const response = await this.makeRequest<any>(
      '/wit/workitems/$Bug',
      {
        method: 'POST',
        body: JSON.stringify(patchDocument),
        headers: {
          'Content-Type': 'application/json-patch+json'
        }
      }
    );

    logger.info('bug_created', {
      id: response.id,
      title: data.title,
      url: response.url
    });

    return {
      id: response.id,
      url: response.url
    };
  }

  /**
   * Create a test result work item
   */
  async createTestResult(
    testCaseId: number,
    executionData: {
      outcome: 'Passed' | 'Failed' | 'Blocked';
      duration: number;
      errorMessage?: string;
      stackTrace?: string;
      attachments?: Array<{ url: string; name: string }>;
    }
  ) {
    const result = {
      testCaseId,
      state: 'Completed',
      outcome: executionData.outcome,
      durationInMs: executionData.duration,
      ...(executionData.errorMessage && {
        errorMessage: executionData.errorMessage
      }),
      ...(executionData.stackTrace && {
        stackTrace: executionData.stackTrace
      }),
      attachments: executionData.attachments || []
    };

    return this.makeRequest('/test/runs', {
      method: 'POST',
      body: JSON.stringify(result)
    });
  }

  /**
   * Link test execution to work item
   */
  async linkWorkItems(
    sourceId: number,
    targetId: number,
    linkType: string = 'Relates'
  ) {
    const linkPatch = [
      {
        op: 'add',
        path: '/relations/-',
        value: {
          rel: linkType,
          url: `${this.baseUrl}/wit/workitems/${targetId}`
        }
      }
    ];

    return this.makeRequest<any>(
      `/wit/workitems/${sourceId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(linkPatch),
        headers: {
          'Content-Type': 'application/json-patch+json'
        }
      }
    );
  }

  /**
   * Update work item with comment
   */
  async addComment(workItemId: number, comment: string) {
    return this.makeRequest<any>(
      `/wit/workitems/${workItemId}/comments`,
      {
        method: 'POST',
        body: JSON.stringify({
          text: comment
        })
      }
    );
  }

  /**
   * Query work items using WIQL
   */
  async queryWorkItems(wiql: string) {
    return this.makeRequest<any>(
      '/wit/wiql',
      {
        method: 'POST',
        body: JSON.stringify({ query: wiql })
      }
    );
  }

  /**
   * Get specific work item details
   */
  async getWorkItem(id: number) {
    return this.makeRequest<any>(
      `/wit/workitems/${id}`,
      { method: 'GET' }
    );
  }

  /**
   * Attach file to work item (screenshots, traces, logs)
   */
  async attachFile(
    workItemId: number,
    fileName: string,
    fileContent: Buffer,
    mediaType: string = 'application/octet-stream'
  ) {
    // Upload attachment
    const uploadResponse = await this.makeRequest<any>(
      `/wit/attachments?fileName=${encodeURIComponent(fileName)}`,
      {
        method: 'POST',
        body: fileContent,
        headers: {
          'Content-Type': mediaType
        }
      }
    );

    // Link attachment to work item
    const linkPatch = [
      {
        op: 'add',
        path: '/relations/-',
        value: {
          rel: 'AttachedFile',
          url: uploadResponse.url
        }
      }
    ];

    return this.makeRequest<any>(
      `/wit/workitems/${workItemId}`,
      {
        method: 'PATCH',
        body: JSON.stringify(linkPatch),
        headers: {
          'Content-Type': 'application/json-patch+json'
        }
      }
    );
  }
}

export const createAzureDevOpsClient = (): AzureDevOpsClient => {
  const orgUrl = process.env.AZURE_DEVOPS_ORG_URL;
  const token = process.env.AZURE_DEVOPS_TOKEN;
  const project = process.env.AZURE_DEVOPS_PROJECT;

  if (!orgUrl || !token || !project) {
    throw new Error(
      'Azure DevOps configuration missing: ' +
      'AZURE_DEVOPS_ORG_URL, AZURE_DEVOPS_TOKEN, AZURE_DEVOPS_PROJECT'
    );
  }

  return new AzureDevOpsClient({ orgUrl, token, project });
};
```

---

## 🐛 CREATE_BUG TOOL INTEGRATION

### Tool: create_bug

**Purpose**: Create Azure DevOps bug from test failure with artifacts

**Input Schema**:
```typescript
const createBugInputSchema = z.object({
  testFile: z.string().describe('Path to failed test file'),
  testName: z.string().describe('Name of failed test'),
  errorMessage: z.string().describe('Error message from test failure'),
  stackTrace: z.string().optional().describe('Full stack trace'),
  screenshotPath: z.string().optional().describe('Path to failure screenshot'),
  tracePath: z.string().optional().describe('Path to Playwright trace'),
  reproducibilityRate: z.number().min(0).max(100).optional().describe('Flakiness percentage'),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low']).default('High'),
  assignedTo: z.string().optional().describe('User email to assign bug'),
  linkedTestCaseId: z.number().optional().describe('Link to test case work item'),
  customTags: z.array(z.string()).optional().describe('Additional tags')
}).strict();
```

**Output Schema**:
```typescript
const createBugOutputSchema = z.object({
  bugId: z.number().describe('Created bug work item ID'),
  bugUrl: z.string().describe('URL to bug in Azure DevOps'),
  attachmentsCount: z.number().describe('Number of artifacts attached'),
  linkedItemsCount: z.number().describe('Number of linked items'),
  status: z.enum(['success', 'partial_success', 'failure']),
  message: z.string()
}).strict();
```

**Implementation**:
```typescript
// src/tools/create-bug.ts

import { Tool } from '@modelcontextprotocol/sdk/types';
import { z } from 'zod';
import * as fs from 'fs';
import * as path from 'path';
import { AzureDevOpsClient } from '../integrations/azure-devops';
import { logger } from '../utils/logger';

const inputSchema = z.object({
  testFile: z.string(),
  testName: z.string(),
  errorMessage: z.string(),
  stackTrace: z.string().optional(),
  screenshotPath: z.string().optional(),
  tracePath: z.string().optional(),
  reproducibilityRate: z.number().min(0).max(100).optional(),
  severity: z.enum(['Critical', 'High', 'Medium', 'Low']).default('High'),
  assignedTo: z.string().optional(),
  linkedTestCaseId: z.number().optional(),
  customTags: z.array(z.string()).optional()
}).strict();

export function createBugTool(adoClient: AzureDevOpsClient): Tool {
  return {
    name: 'create_bug',
    description: 'Create Azure DevOps bug from test failure with screenshots and traces',
    inputSchema: {
      type: 'object',
      properties: {
        testFile: { type: 'string' },
        testName: { type: 'string' },
        errorMessage: { type: 'string' },
        stackTrace: { type: 'string' },
        screenshotPath: { type: 'string' },
        tracePath: { type: 'string' },
        reproducibilityRate: { type: 'number' },
        severity: { enum: ['Critical', 'High', 'Medium', 'Low'] },
        assignedTo: { type: 'string' },
        linkedTestCaseId: { type: 'number' },
        customTags: { type: 'array', items: { type: 'string' } }
      },
      required: ['testFile', 'testName', 'errorMessage']
    }
  };
}

export async function handleCreateBug(
  input: unknown,
  adoClient: AzureDevOpsClient
) {
  const startTime = Date.now();
  let attachmentCount = 0;
  let linkedCount = 0;

  try {
    const validated = inputSchema.parse(input);

    logger.info('create_bug_start', {
      testFile: validated.testFile,
      testName: validated.testName,
      severity: validated.severity
    });

    // Build bug title and description
    const bugTitle = `Test Failure: ${validated.testName}`;
    const bugDescription = buildBugDescription(validated);

    // Create the bug
    const bugData = {
      title: bugTitle,
      description: bugDescription,
      severity: validated.severity,
      assignedTo: validated.assignedTo,
      tags: [
        'automated-failure',
        'playwright',
        ...(validated.customTags || [])
      ]
    };

    if (validated.reproducibilityRate && validated.reproducibilityRate < 50) {
      bugData.tags.push('flaky-test');
    }

    const { id: bugId, url: bugUrl } = await adoClient.createBug(bugData);

    logger.info('bug_created_success', {
      bugId,
      title: bugTitle,
      url: bugUrl
    });

    // Attach artifacts
    if (validated.screenshotPath && fs.existsSync(validated.screenshotPath)) {
      try {
        const screenshotContent = fs.readFileSync(validated.screenshotPath);
        await adoClient.attachFile(
          bugId,
          `failure-${Date.now()}.png`,
          screenshotContent,
          'image/png'
        );
        attachmentCount++;
        logger.debug('screenshot_attached', { bugId, path: validated.screenshotPath });
      } catch (error) {
        logger.warn('screenshot_attach_failed', {
          bugId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    if (validated.tracePath && fs.existsSync(validated.tracePath)) {
      try {
        const traceContent = fs.readFileSync(validated.tracePath);
        await adoClient.attachFile(
          bugId,
          `trace-${Date.now()}.zip`,
          traceContent,
          'application/zip'
        );
        attachmentCount++;
        logger.debug('trace_attached', { bugId, path: validated.tracePath });
      } catch (error) {
        logger.warn('trace_attach_failed', {
          bugId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    // Link to test case if provided
    if (validated.linkedTestCaseId) {
      try {
        await adoClient.linkWorkItems(bugId, validated.linkedTestCaseId, 'Related');
        linkedCount++;
        logger.debug('test_case_linked', {
          bugId,
          testCaseId: validated.linkedTestCaseId
        });
      } catch (error) {
        logger.warn('test_case_link_failed', {
          bugId,
          testCaseId: validated.linkedTestCaseId,
          error: error instanceof Error ? error.message : String(error)
        });
      }
    }

    // Add comment with execution context
    try {
      const comment = `
**Automated Test Failure Report**

**Test File**: ${validated.testFile}
**Severity**: ${validated.severity}
${validated.reproducibilityRate ? `**Flakiness**: ${validated.reproducibilityRate}%` : ''}

**Error**: 
\`\`\`
${validated.errorMessage}
\`\`\`

${validated.stackTrace ? `**Stack Trace**:\n\`\`\`\n${validated.stackTrace}\n\`\`\`` : ''}

**Generated by**: MCP Playwright Server
**Generated at**: ${new Date().toISOString()}
      `.trim();

      await adoClient.addComment(bugId, comment);
      logger.debug('comment_added', { bugId });
    } catch (error) {
      logger.warn('comment_add_failed', {
        bugId,
        error: error instanceof Error ? error.message : String(error)
      });
    }

    const duration = Date.now() - startTime;

    logger.info('create_bug_success', {
      bugId,
      duration,
      attachmentCount,
      linkedCount
    });

    return {
      bugId,
      bugUrl,
      attachmentsCount: attachmentCount,
      linkedItemsCount: linkedCount,
      status: 'success',
      message: `Bug #${bugId} created successfully with ${attachmentCount} attachments`
    };

  } catch (error) {
    const duration = Date.now() - startTime;

    if (error instanceof z.ZodError) {
      logger.error('create_bug_validation_error', {
        errors: error.errors,
        duration
      });

      return {
        bugId: 0,
        bugUrl: '',
        attachmentsCount: 0,
        linkedItemsCount: 0,
        status: 'failure',
        message: `Validation error: ${error.errors.map(e => e.message).join(', ')}`
      };
    }

    logger.error('create_bug_failed', {
      error: error instanceof Error ? error.message : String(error),
      duration,
      attachmentCount,
      linkedCount
    });

    return {
      bugId: 0,
      bugUrl: '',
      attachmentsCount: attachmentCount,
      linkedItemsCount: linkedCount,
      status: 'partial_success',
      message: `Error creating bug: ${error instanceof Error ? error.message : String(error)}`
    };
  }
}

function buildBugDescription(input: z.infer<typeof inputSchema>): string {
  const lines = [
    '## Test Failure Details',
    '',
    `**Test File**: \`${input.testFile}\``,
    `**Test Name**: ${input.testName}`,
    `**Severity**: ${input.severity}`,
    ''
  ];

  if (input.reproducibilityRate !== undefined) {
    lines.push(`**Reproducibility**: ${input.reproducibilityRate}% (flaky test)`);
    lines.push('');
  }

  lines.push('## Error Message');
  lines.push('```');
  lines.push(input.errorMessage);
  lines.push('```');
  lines.push('');

  if (input.stackTrace) {
    lines.push('## Stack Trace');
    lines.push('```');
    lines.push(input.stackTrace);
    lines.push('```');
    lines.push('');
  }

  lines.push('## Artifacts');
  if (input.screenshotPath) {
    lines.push(`- Screenshot: \`${input.screenshotPath}\``);
  }
  if (input.tracePath) {
    lines.push(`- Trace: \`${input.tracePath}\``);
  }

  lines.push('');
  lines.push('*Report generated by MCP Playwright Server*');

  return lines.join('\n');
}
```

---

## 📊 USAGE EXAMPLES

### Example 1: Create Bug from Test Failure

```typescript
// When run_test fails
const failure = {
  testFile: 'tests/login.spec.ts',
  testName: 'User Login - Valid Credentials',
  errorMessage: 'Timeout: Selector ".submit-btn" did not resolve within 5000ms',
  stackTrace: 'Error: timeout\n    at runTest (/src/runner.ts:45:23)',
  screenshotPath: 'test-results/login-failure.png',
  tracePath: 'test-results/trace.zip',
  reproducibilityRate: 75,
  severity: 'High',
  assignedTo: 'john@contoso.com',
  customTags: ['regression', 'login-flow']
};

const result = await handleCreateBug(failure, adoClient);
// Returns: { bugId: 12345, bugUrl: '...', attachmentsCount: 2, ... }
```

### Example 2: Flaky Test Detection

```typescript
// When a test passes sometimes but fails others
const flakyTestBug = {
  testFile: 'tests/payments.spec.ts',
  testName: 'Process Payment - Credit Card',
  errorMessage: 'Network timeout: Failed to connect to payment gateway',
  reproducibilityRate: 30,  // Only fails 30% of the time
  severity: 'High',
  customTags: ['flaky-test', 'intermittent', 'network-dependent'],
  linkedTestCaseId: 5678
};

const result = await handleCreateBug(flakyTestBug, adoClient);
// Bug tagged with 'flaky-test' automatically
```

### Example 3: Integration with analyze_failure

```typescript
// analyze_failure → identifies root cause → create_bug
const analysisResult = await handleAnalyzeFailure(logData, {});

const bugData = {
  testFile: 'tests/checkout.spec.ts',
  testName: 'Checkout - Apply Coupon',
  errorMessage: analysisResult.rootCause.summary,
  stackTrace: analysisResult.rootCause.details,
  screenshotPath: analysisResult.artifacts.screenshot,
  reproducibilityRate: analysisResult.reproducibilityRate,
  severity: analysisResult.rootCause.severity,
  customTags: analysisResult.rootCause.tags
};

const bugResult = await handleCreateBug(bugData, adoClient);
```

---

## 🔄 WIQL QUERIES FOR TEST TRACKING

```typescript
// Find all test-related bugs created this week
const recentBugs = await adoClient.queryWorkItems(`
  SELECT [System.Id], [System.Title], [System.State]
  FROM workitems
  WHERE [System.WorkItemType] = 'Bug'
  AND [System.Tags] CONTAINS 'automated-failure'
  AND [System.ChangedDate] >= @Today - 7
  ORDER BY [System.Id] DESC
`);

// Find flaky tests
const flakyTests = await adoClient.queryWorkItems(`
  SELECT [System.Id], [System.Title]
  FROM workitems
  WHERE [System.Tags] CONTAINS 'flaky-test'
  AND [System.State] <> 'Closed'
`);

// Find bugs resolved by developers in this sprint
const resolvedBugs = await adoClient.queryWorkItems(`
  SELECT [System.Id], [System.Title], [System.AssignedTo]
  FROM workitems
  WHERE [System.WorkItemType] = 'Bug'
  AND [System.IterationPath] = '@CurrentIteration'
  AND [System.State] = 'Resolved'
`);
```

---

## 🚨 TROUBLESHOOTING

| Issue | Solution |
|-------|----------|
| **401 Unauthorized** | Verify PAT token is valid and not expired. Regenerate if needed. |
| **403 Forbidden** | Check PAT has Work Items (Read & Write) scope. Check project permissions. |
| **404 Not Found** | Verify org URL, project name, and work item IDs are correct. |
| **500 Server Error** | Check request format (JSON Patch). Check payload size limits. |
| **Attachment Upload Fails** | File size limit is 60MB. Compress trace files. Check file format. |
| **Link Creation Fails** | Verify both work item IDs exist. Check link type validity (Related, Duplicate, etc.). |
| **Comment Not Appearing** | Check HTML encoding in comment text. Verify user has Comment permission. |

---

## ✅ PRODUCTION CHECKLIST

- [ ] PAT token created with correct scopes
- [ ] Environment variables configured securely
- [ ] AzureDevOpsClient tested with connection verification
- [ ] Error handling implemented for all API calls
- [ ] Logging configured with sensitive data filtering
- [ ] Artifact attachment size limits enforced
- [ ] Rate limiting implemented for API calls
- [ ] Retry logic for transient failures
- [ ] Bug creation template tested
- [ ] Link types validated
- [ ] Team notifications configured
- [ ] Monitoring/alerting set up for integration failures

