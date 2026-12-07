#!/usr/bin/env node

/**
 * MCP ↔ PAutomation Connection Test
 * Tests if MCP server can successfully run PAutomation tests
 */

import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverPath = path.join(__dirname, 'MCP', 'dist', 'server.js');
const testFile = 'tests/e2e/01-login.spec.ts';

// Colors
const colors = {
  reset: '\x1b[0m',
  green: '\x1b[32m',
  red: '\x1b[31m',
  yellow: '\x1b[33m',
  cyan: '\x1b[36m',
  bold: '\x1b[1m',
};

function log(type, message) {
  const timestamp = new Date().toLocaleTimeString();
  let prefix = '';
  
  switch (type) {
    case 'success':
      prefix = `${colors.green}✅${colors.reset}`;
      break;
    case 'error':
      prefix = `${colors.red}❌${colors.reset}`;
      break;
    case 'info':
      prefix = `${colors.cyan}ℹ️${colors.reset}`;
      break;
    case 'section':
      console.log(`\n${colors.bold}${colors.cyan}═══ ${message} ═══${colors.reset}\n`);
      return;
  }

  console.log(`${prefix} [${timestamp}] ${message}`);
}

async function testConnection() {
  log('section', 'MCP ↔ PAutomation Connection Test');

  const client = new Client({ name: 'connection-test', version: '1.0.0' });
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [serverPath],
    cwd: __dirname,
    stderr: 'pipe',
  });

  try {
    log('info', `MCP Server: ${serverPath}`);
    log('info', `Test File: ${testFile}`);
    log('info', `Working from: ${__dirname}\n`);

    log('info', 'Connecting to MCP server...');
    await client.connect(transport);
    log('success', 'Connected to MCP server');

    log('info', 'Listing available tools...');
    const { tools } = await client.listTools();
    log('success', `Found ${tools.length} tools:`);
    tools.forEach(t => console.log(`   • ${colors.cyan}${t.name}${colors.reset}`));

    log('info', `Calling run_test with: ${testFile}`);
    const result = await client.callTool({
      name: 'run_test',
      arguments: { testFile }
    });

    log('success', 'Tool executed!\n');

    const content = result.structuredContent;
    console.log(`${colors.bold}Result Summary:${colors.reset}`);
    console.log(`  Status: ${content.status}`);
    console.log(`  Result: ${content.result}`);
    console.log(`  Exit Code: ${content.exitCode}`);
    
    if (content.error) {
      console.log(`  Error: ${content.error}`);
    }

    console.log(`\n${colors.bold}Test Output:${colors.reset}`);
    console.log(content.stdout.substring(0, 500));
    if (content.stdout.length > 500) {
      console.log('... (truncated)');
    }

    console.log('');
    if (result.isError) {
      log('error', 'Test execution failed');
      console.log(`\nStderr: ${content.stderr}`);
      return false;
    } else {
      log('success', 'Test execution successful!');
      return true;
    }

  } catch (error) {
    log('error', `Connection failed: ${error.message}`);
    console.log(`\nFull error: ${error.stack}`);
    return false;
  }
}

// Run test
(async () => {
  try {
    console.log('\n');
    const success = await testConnection();
    
    console.log('\n' + colors.bold + '═══════════════════════════════════' + colors.reset);
    if (success) {
      console.log(colors.green + colors.bold + '✅ MCP ↔ PAutomation: CONNECTED' + colors.reset);
      console.log('\nThe MCP server successfully executed PAutomation tests!');
      console.log('You can now use MCP with Copilot to run your tests.');
    } else {
      console.log(colors.red + colors.bold + '❌ MCP ↔ PAutomation: NOT CONNECTED' + colors.reset);
      console.log('\nCheck the errors above and ensure:');
      console.log('  1. PAutomation folder exists with tests');
      console.log('  2. Playwright is installed in PAutomation');
      console.log('  3. Node.js is properly configured');
    }
    console.log('═══════════════════════════════════\n');
    
    process.exit(success ? 0 : 1);
  } catch (err) {
    log('error', `Unexpected error: ${err.message}`);
    process.exit(1);
  }
})();
