import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
const runDirectory = join(projectRoot, 'reports', 'allure', timestamp);
const resultsDirectory = join(runDirectory, 'allure-results');
const reportDirectory = join(runDirectory, 'allure-report');

function run(command, args, env) {
  return new Promise((resolveRun, rejectRun) => {
    const child = spawn(command, args, {
      cwd: projectRoot,
      env,
      stdio: 'inherit',
    });

    child.once('error', rejectRun);
    child.once('close', (code, signal) => resolveRun({ code, signal }));
  });
}

async function main() {
  await mkdir(resultsDirectory, { recursive: true });

  const env = {
    ...process.env,
    ALLURE_RESULTS_DIR: resultsDirectory,
  };
  const playwrightCli = join(projectRoot, 'node_modules', '@playwright', 'test', 'cli.js');
  const allureCli = join(projectRoot, 'node_modules', 'allure', 'cli.js');

  console.log(`Allure run folder: ${runDirectory}`);
  const testRun = await run(
    process.execPath,
    [
      playwrightCli,
      'test',
      '--config',
      join(projectRoot, 'config', 'playwright.config.ts'),
      ...process.argv.slice(2),
    ],
    env,
  );

  const reportRun = await run(
    process.execPath,
    [
      allureCli,
      'classic',
      resultsDirectory,
      '--output',
      reportDirectory,
      '--single-file',
    ],
    env,
  );

  if (reportRun.code !== 0) {
    console.error(`Allure report generation failed (exit code: ${reportRun.code ?? reportRun.signal}).`);
    process.exitCode = reportRun.code ?? 1;
    return;
  }

  console.log(`Allure HTML report: ${join(reportDirectory, 'index.html')}`);
  if (testRun.code !== 0) {
    console.error(`Playwright tests failed (exit code: ${testRun.code ?? testRun.signal}).`);
    process.exitCode = testRun.code ?? 1;
  }
}

main().catch((error) => {
  console.error('Allure test run failed:', error);
  process.exitCode = 1;
});
