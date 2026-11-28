import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const publicImports = [
  ...[
    'api',
    'chart-spec',
    'dataset',
    'transforms',
    'billing',
    'errors',
    'chart-catalog',
    'spec-v2',
    'palette',
    'render-api',
    'fixtures-v2',
    'render-conformance',
  ].map((subpath) => ({
    cwd: path.join(workspaceRoot, 'packages', 'contracts'),
    specifier: `@plotlume/contracts/${subpath}`,
  })),
  {
    cwd: path.join(workspaceRoot, 'packages', 'contracts'),
    specifier: '@plotlume/contracts/schemas/bootstrap',
  },
  {
    cwd: path.join(workspaceRoot, 'packages', 'sdk'),
    specifier: '@plotlume/sdk',
  },
  {
    cwd: path.join(workspaceRoot, 'packages', 'sdk'),
    specifier: '@plotlume/sdk/client',
  },
  {
    cwd: path.join(workspaceRoot, 'packages', 'render'),
    specifier: '@plotlume/render',
  },
  {
    cwd: path.join(workspaceRoot, 'packages', 'embed'),
    specifier: '@plotlume/embed',
  },
];

for (const publicImport of publicImports) {
  const result = spawnSync(
    process.execPath,
    ['--input-type=module', '--eval', `await import(${JSON.stringify(publicImport.specifier)})`],
    {
      cwd: publicImport.cwd,
      encoding: 'utf8',
    },
  );

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    process.stderr.write(result.stderr);
    throw new Error(
      `Compiled public import ${publicImport.specifier} failed with status ${result.status ?? 'unknown'}`,
    );
  }
}

console.log(`Verified ${publicImports.length} compiled public package imports.`);
