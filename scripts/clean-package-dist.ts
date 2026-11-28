import { rmSync } from 'node:fs';
import path from 'node:path';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

const workspaceRoot = fileURLToPath(new URL('../', import.meta.url));
const packageDirectories: Readonly<Record<string, string>> = {
  contracts: path.join(workspaceRoot, 'packages', 'contracts'),
  sdk: path.join(workspaceRoot, 'packages', 'sdk'),
  render: path.join(workspaceRoot, 'packages', 'render'),
  embed: path.join(workspaceRoot, 'packages', 'embed'),
};
const packageName = process.argv[2] ?? '';
const packageDirectory = packageDirectories[packageName];
if (!packageDirectory) throw new Error(`Unknown package dist target: ${packageName}`);
const target = path.resolve(packageDirectory, 'dist');
if (path.dirname(target) !== path.resolve(packageDirectory) || path.basename(target) !== 'dist') {
  throw new Error('Refusing to clean a path outside the selected package');
}
rmSync(target, { recursive: true, force: true });
