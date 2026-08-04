import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const packageNames = ['@plotlume/contracts', '@plotlume/sdk'] as const;

interface PackReport {
  name: string;
  version: string;
  files: Array<{ path: string }>;
}

function pnpm(arguments_: string[], cwd = workspaceRoot): string {
  const pnpmCli = process.env['npm_execpath'];
  if (!pnpmCli) throw new Error('Package consumer smoke must run through pnpm');
  const result = spawnSync(process.execPath, [pnpmCli, ...arguments_], {
    cwd,
    env: process.env,
    encoding: 'utf8',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    process.stderr.write(result.stdout);
    process.stderr.write(result.stderr);
    throw new Error(
      `pnpm ${arguments_.join(' ')} exited with status ${result.status ?? 'unknown'}`,
    );
  }
  return result.stdout;
}

function packReport(packageName: (typeof packageNames)[number]): PackReport {
  const output = pnpm(['--filter', packageName, 'pack', '--dry-run', '--json']);
  const jsonStart = output.lastIndexOf('\n{');
  if (jsonStart < 0) throw new Error(`Could not read ${packageName} pack report`);
  return JSON.parse(output.slice(jsonStart + 1)) as PackReport;
}

function assertPackFiles(report: PackReport): void {
  const paths = report.files.map((file) => file.path);
  if (paths.some((file) => /(?:^|\/)\w+\.test\./u.test(file))) {
    throw new Error(`${report.name} tarball contains test output`);
  }
  for (const file of paths) {
    if (
      !['LICENSE', 'README.md', 'package.json'].includes(file) &&
      !/^dist\/(?:[a-z0-9-]+\/)*[a-z0-9-]+\.(?:d\.ts|js)(?:\.map)?$/u.test(file)
    ) {
      throw new Error(`${report.name} tarball contains unexpected file: ${file}`);
    }
  }
  for (const required of [
    'LICENSE',
    'README.md',
    'package.json',
    'dist/index.js',
    'dist/index.d.ts',
  ]) {
    if (!paths.includes(required)) throw new Error(`${report.name} tarball is missing ${required}`);
  }
}

function tarballName(report: PackReport): string {
  return `${report.name.replace(/^@/u, '').replace('/', '-')}-${report.version}.tgz`;
}

export function runPackageConsumerSmoke(): void {
  const temporaryRoot = mkdtempSync(path.join(tmpdir(), 'plotlume-package-consumer-'));
  const packsRoot = path.join(temporaryRoot, 'packs');
  const consumerRoot = path.join(temporaryRoot, 'consumer');
  mkdirSync(packsRoot);
  mkdirSync(consumerRoot);
  try {
    const reports = packageNames.map(packReport);
    reports.forEach(assertPackFiles);
    for (const report of reports) {
      pnpm(['--filter', report.name, 'pack', '--pack-destination', packsRoot]);
      if (!existsSync(path.join(packsRoot, tarballName(report)))) {
        throw new Error(`Missing packed tarball for ${report.name}`);
      }
    }

    const contractsReport = reports.find((report) => report.name === '@plotlume/contracts')!;
    const sdkReport = reports.find((report) => report.name === '@plotlume/sdk')!;
    const contractsTarball = `file:${path.join(packsRoot, tarballName(contractsReport)).replaceAll('\\', '/')}`;
    const sdkTarball = `file:${path.join(packsRoot, tarballName(sdkReport)).replaceAll('\\', '/')}`;
    writeFileSync(
      path.join(consumerRoot, 'package.json'),
      JSON.stringify({
        name: 'plotlume-package-smoke-consumer',
        private: true,
        type: 'module',
        dependencies: {
          '@plotlume/contracts': contractsTarball,
          '@plotlume/sdk': sdkTarball,
        },
        pnpm: {
          overrides: {
            '@plotlume/contracts': contractsTarball,
          },
        },
      }),
    );
    pnpm(['install', '--offline', '--ignore-scripts'], consumerRoot);

    const installedSdk = JSON.parse(
      readFileSync(
        path.join(consumerRoot, 'node_modules', '@plotlume', 'sdk', 'package.json'),
        'utf8',
      ),
    ) as { dependencies?: Record<string, string> };
    if (installedSdk.dependencies?.['@plotlume/contracts'] !== '^0.1.0') {
      throw new Error('Packed SDK did not rewrite @plotlume/contracts to ^0.1.0');
    }

    const smokePath = path.join(consumerRoot, 'smoke.mjs');
    writeFileSync(
      smokePath,
      `import { Plotlume } from '@plotlume/sdk';
const client = new Plotlume({ apiKey: 'pl_live_package_smoke', fetch: async () => new Response(JSON.stringify({ credits: 9, reservedCredits: 0, totalCreditsCharged: 1, generations: 1 }), { status: 200, headers: { 'content-type': 'application/json' } }) });
const usage = await client.usage.get();
if (usage.credits !== 9 || usage.generations !== 1) throw new Error('Installed SDK execution failed');
`,
    );
    for (const nodeArguments of [[smokePath], ['--conditions=development', smokePath]]) {
      const execution = spawnSync(process.execPath, nodeArguments, {
        cwd: consumerRoot,
        env: process.env,
        encoding: 'utf8',
      });
      if (execution.error) throw execution.error;
      if (execution.status !== 0) {
        process.stderr.write(execution.stdout);
        process.stderr.write(execution.stderr);
        throw new Error(
          `Installed consumer (${nodeArguments.join(' ')}) exited with status ${execution.status ?? 'unknown'}`,
        );
      }
    }
    process.stdout.write(
      `Packed, installed offline, imported, and executed ${contractsReport.name}@${contractsReport.version} with ${sdkReport.name}@${sdkReport.version} under default and development conditions.\n`,
    );
  } finally {
    const resolvedRoot = path.resolve(temporaryRoot);
    if (path.dirname(resolvedRoot) !== path.resolve(tmpdir())) {
      throw new Error('Refusing to remove package smoke directory outside the system temp root');
    }
    rmSync(resolvedRoot, { recursive: true, force: true });
  }
}

const invokedPath = process.argv[1];
if (invokedPath && pathToFileURL(path.resolve(invokedPath)).href === import.meta.url) {
  runPackageConsumerSmoke();
}
