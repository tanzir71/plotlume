import { spawnSync } from 'node:child_process';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

import { inspectPrerenderedSite } from './prerender.ts';

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const pnpmCli = process.env['npm_execpath'];
if (!pnpmCli) throw new Error('test:prerender must run through pnpm');

const build = spawnSync(process.execPath, [pnpmCli, '--filter', '@plotlume/web', 'build'], {
  cwd: workspaceRoot,
  env: process.env,
  stdio: 'inherit',
});
if (build.error) throw build.error;
if (build.status !== 0)
  throw new Error(`Web build failed with status ${build.status ?? 'unknown'}`);

const result = inspectPrerenderedSite(path.join(workspaceRoot, 'apps', 'web', 'dist'));
process.stdout.write(`Validated ${result.routes} prerendered public routes.\n`);
