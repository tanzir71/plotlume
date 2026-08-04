import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const pagesBuildVariableNames = [
  'VITE_API_BASE_URL',
  'VITE_BILLING_ENABLED',
  'VITE_CHECKOUT_GROWTH_URL',
  'VITE_CHECKOUT_SCALE_URL',
  'VITE_CHECKOUT_STARTER_URL',
  'VITE_CLERK_PUBLISHABLE_KEY',
  'VITE_PREVIEW_MODE',
] as const;

export type PagesReleaseTarget = 'preview' | 'production';
type PagesBuildVariableName = (typeof pagesBuildVariableNames)[number];
export type PagesEnvironment = {
  projectName: string;
  branch: string;
  buildVariables: Record<PagesBuildVariableName, string>;
};
export type PagesEnvironmentMatrix = Record<'local' | PagesReleaseTarget, PagesEnvironment>;

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const webRoot = path.join(workspaceRoot, 'apps', 'web');
const matrix = JSON.parse(
  readFileSync(path.join(webRoot, 'pages-environments.json'), 'utf8'),
) as PagesEnvironmentMatrix;

function requiredValue(
  environment: Readonly<NodeJS.ProcessEnv>,
  name: PagesBuildVariableName,
): string {
  const value = environment[name]?.trim();
  if (!value) throw new Error(`${name} is required for a live Pages release build`);
  if (/(?:replace|placeholder|example)|\.invalid(?:\/|$)/iu.test(value)) {
    throw new Error(`${name} still contains a placeholder value`);
  }
  return value;
}

function reviewedValue(
  target: PagesReleaseTarget,
  name: PagesBuildVariableName,
  value: string | undefined,
): string {
  const normalized = value?.trim();
  if (!normalized || /(?:replace|placeholder|example)|\.invalid(?:\/|$)/iu.test(normalized)) {
    throw new Error(
      `apps/web/pages-environments.json ${target}.${name} must be replaced with a reviewed value`,
    );
  }
  return normalized;
}

function validHttpsUrl(name: PagesBuildVariableName, value: string): URL {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new Error(`${name} must be an absolute HTTPS URL`);
  }
  if (parsed.protocol !== 'https:') throw new Error(`${name} must be an absolute HTTPS URL`);
  return parsed;
}

export function createPagesReleaseEnvironment(
  target: PagesReleaseTarget,
  ambientEnvironment: Readonly<NodeJS.ProcessEnv>,
  environmentMatrix: PagesEnvironmentMatrix = matrix,
): NodeJS.ProcessEnv {
  const release = environmentMatrix[target];
  const values = Object.fromEntries(
    pagesBuildVariableNames.map((name) => [name, requiredValue(ambientEnvironment, name)]),
  ) as Record<PagesBuildVariableName, string>;

  for (const name of pagesBuildVariableNames) {
    const expected = reviewedValue(target, name, release.buildVariables[name]);
    if (values[name] !== expected) {
      throw new Error(`${name} must match the reviewed ${target} Pages matrix value`);
    }
  }

  if (values.VITE_PREVIEW_MODE !== 'live') {
    throw new Error('VITE_PREVIEW_MODE must be live for a Cloudflare Pages release');
  }
  if (values.VITE_BILLING_ENABLED !== 'true') {
    throw new Error('VITE_BILLING_ENABLED must be true for preview and production releases');
  }
  validHttpsUrl('VITE_API_BASE_URL', values.VITE_API_BASE_URL);
  for (const name of [
    'VITE_CHECKOUT_STARTER_URL',
    'VITE_CHECKOUT_GROWTH_URL',
    'VITE_CHECKOUT_SCALE_URL',
  ] as const) {
    validHttpsUrl(name, values[name]);
  }
  const requiredClerkPrefix = target === 'production' ? 'pk_live_' : 'pk_test_';
  if (!values.VITE_CLERK_PUBLISHABLE_KEY.startsWith(requiredClerkPrefix)) {
    throw new Error(
      `VITE_CLERK_PUBLISHABLE_KEY must start with ${requiredClerkPrefix} for ${target}`,
    );
  }

  const sanitizedEnvironment = Object.fromEntries(
    Object.entries(ambientEnvironment).filter(([name]) => !name.toUpperCase().startsWith('VITE_')),
  );
  return { ...sanitizedEnvironment, ...values };
}

function run(command: string, arguments_: string[], environment: NodeJS.ProcessEnv): void {
  const result = spawnSync(command, arguments_, {
    cwd: workspaceRoot,
    env: environment,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`${path.basename(command)} exited with status ${result.status ?? 'unknown'}`);
  }
}

export function assertLivePagesOutput(
  outputRoot: string,
  environment: Readonly<NodeJS.ProcessEnv>,
): void {
  const index = readFileSync(path.join(outputRoot, 'index.html'), 'utf8');
  if (!index.includes('data-plotlume-prerender="live"')) {
    throw new Error('Pages release output is not stamped as a live prerender');
  }
  if (index.includes('Fixture-only preview')) {
    throw new Error('Pages release output contains fixture-only UI');
  }

  const files = readdirSync(outputRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:html|js)$/u.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
  const output = files.map((file) => readFileSync(file, 'utf8')).join('\n');
  for (const name of [
    'VITE_API_BASE_URL',
    'VITE_CLERK_PUBLISHABLE_KEY',
    'VITE_CHECKOUT_STARTER_URL',
    'VITE_CHECKOUT_GROWTH_URL',
    'VITE_CHECKOUT_SCALE_URL',
  ] as const) {
    const value = environment[name];
    if (!value || !output.includes(value)) {
      throw new Error(`Pages release output does not contain the validated ${name} value`);
    }
  }
}

export function buildPagesRelease(
  target: PagesReleaseTarget,
  ambientEnvironment: Readonly<NodeJS.ProcessEnv> = process.env,
): NodeJS.ProcessEnv {
  const environment = createPagesReleaseEnvironment(target, ambientEnvironment);
  const pnpmCli = process.env['npm_execpath'];
  if (!pnpmCli) throw new Error('Pages release builds must run through pnpm');

  run(process.execPath, [pnpmCli, '--filter', '@plotlume/contracts', 'build'], environment);
  run(process.execPath, [pnpmCli, '--filter', '@plotlume/web', 'build'], environment);
  assertLivePagesOutput(path.join(webRoot, 'dist'), environment);
  return environment;
}

export function deployPagesRelease(
  target: PagesReleaseTarget,
  ambientEnvironment: Readonly<NodeJS.ProcessEnv> = process.env,
): void {
  const environment = buildPagesRelease(target, ambientEnvironment);
  const release = matrix[target];
  const wranglerCli = path.join(
    workspaceRoot,
    'apps',
    'api',
    'node_modules',
    'wrangler',
    'bin',
    'wrangler.js',
  );
  run(
    process.execPath,
    [
      wranglerCli,
      'pages',
      'deploy',
      'dist',
      '--cwd',
      'apps/web',
      '--project-name',
      release.projectName,
      '--branch',
      release.branch,
    ],
    environment,
  );
}

const invokedPath = process.argv[1];
if (invokedPath && pathToFileURL(path.resolve(invokedPath)).href === import.meta.url) {
  const target = process.argv[2];
  if (target !== 'preview' && target !== 'production') {
    throw new Error('Usage: build-pages-release.ts <preview|production> [--deploy]');
  }
  if (process.argv.includes('--deploy')) deployPagesRelease(target);
  else buildPagesRelease(target);
}
