import { spawnSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
import process from 'node:process';

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const webRoot = path.join(workspaceRoot, 'apps', 'web');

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

  runNodeCli(
    typescriptCli,
    ['-b', 'apps/web', '--pretty', 'false'],
    fixtureEnvironment,
    workspaceRoot,
  );
  runNodeCli(viteCli, ['build', '--mode', 'preview'], fixtureEnvironment, webRoot);
}

const invokedPath = process.argv[1];

if (invokedPath && pathToFileURL(path.resolve(invokedPath)).href === import.meta.url) {
  buildFixturePreview();
}
