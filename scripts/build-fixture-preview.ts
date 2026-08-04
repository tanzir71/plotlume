import { spawnSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const webRoot = path.join(workspaceRoot, 'apps', 'web');
const webOutputRoot = path.join(webRoot, 'dist');

export function createFixtureBuildEnvironment(
  ambientEnvironment: Readonly<NodeJS.ProcessEnv>,
): NodeJS.ProcessEnv {
  const sanitizedEnvironment = Object.fromEntries(
    Object.entries(ambientEnvironment).filter(([name]) => !name.toUpperCase().startsWith('VITE_')),
  );

  return {
    ...sanitizedEnvironment,
    VITE_PREVIEW_MODE: 'fixture',
    VITE_API_BASE_URL: '',
    VITE_BILLING_ENABLED: 'false',
  };
}

function runNodeCli(
  scriptPath: string,
  arguments_: string[],
  environment: NodeJS.ProcessEnv,
  workingDirectory: string,
): void {
  const result = spawnSync(process.execPath, [scriptPath, ...arguments_], {
    cwd: workingDirectory,
    env: environment,
    stdio: 'inherit',
  });

  if (result.error) {
    throw result.error;
  }

  if (result.status !== 0) {
    throw new Error(
      `${path.basename(scriptPath)} exited with status ${result.status ?? 'unknown'}`,
    );
  }
}

export function buildFixturePreview(ambientEnvironment = process.env): void {
  const fixtureEnvironment = createFixtureBuildEnvironment(ambientEnvironment);
  const typescriptCli = path.join(workspaceRoot, 'node_modules', 'typescript', 'bin', 'tsc');
  const viteCli = path.join(webRoot, 'node_modules', 'vite', 'bin', 'vite.js');
  const prerenderCli = path.join(workspaceRoot, 'scripts', 'prerender.ts');

  runNodeCli(
    typescriptCli,
    ['-b', 'apps/web', '--pretty', 'false'],
    fixtureEnvironment,
    workspaceRoot,
  );
  runNodeCli(viteCli, ['build', '--mode', 'preview'], fixtureEnvironment, webRoot);
  runNodeCli(
    viteCli,
    ['build', '--mode', 'preview', '--ssr', 'src/entry-server.tsx', '--outDir', 'dist-ssr'],
    fixtureEnvironment,
    webRoot,
  );
  runNodeCli(prerenderCli, [], fixtureEnvironment, workspaceRoot);
  assertFixtureBuildOutput(
    webOutputRoot,
    Object.entries(ambientEnvironment)
      .filter(
        ([name, value]) => name.toUpperCase().startsWith('VITE_') && (value?.length ?? 0) >= 8,
      )
      .map(([, value]) => value as string),
  );
}

export function assertFixtureBuildOutput(
  outputRoot: string,
  forbiddenValues: readonly string[],
): void {
  const index = readFileSync(path.join(outputRoot, 'index.html'), 'utf8');
  const robots = readFileSync(path.join(outputRoot, 'robots.txt'), 'utf8');
  for (const expected of [
    'data-plotlume-prerender="fixture"',
    'name="plotlume-preview" content="fixture-only"',
    'content="noindex,nofollow"',
    'Fixture-only preview',
  ]) {
    if (!index.includes(expected)) throw new Error(`Fixture preview is missing ${expected}`);
  }
  if (!robots.includes('Disallow: /')) throw new Error('Fixture robots.txt must disallow crawling');

  const files = readdirSync(outputRoot, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile() && /\.(?:css|html|js|json|txt|xml)$/u.test(entry.name))
    .map((entry) => path.join(entry.parentPath, entry.name));
  const output = files.map((file) => readFileSync(file, 'utf8')).join('\n');
  for (const forbidden of forbiddenValues) {
    if (output.includes(forbidden))
      throw new Error('Fixture preview contains a sanitized VITE value');
  }
}

const invokedPath = process.argv[1];

if (invokedPath && pathToFileURL(path.resolve(invokedPath)).href === import.meta.url) {
  buildFixturePreview();
}
