import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

function packageJson(path: string): Record<string, unknown> {
  return JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8')) as Record<
    string,
    unknown
  >;
}

describe('registry package graph', () => {
  it('publishes contracts and points the SDK at a compatible registry version', () => {
    const contracts = packageJson('../packages/contracts/package.json');
    const sdk = packageJson('../packages/sdk/package.json');

    expect(contracts).toMatchObject({
      name: '@plotlume/contracts',
      version: '0.1.0',
      license: 'MIT',
      publishConfig: { access: 'public' },
      repository: {
        type: 'git',
        url: 'https://github.com/plotlume/plotlume.git',
        directory: 'packages/contracts',
      },
    });
    expect(contracts).not.toHaveProperty('private');
    expect(sdk).toMatchObject({
      repository: {
        type: 'git',
        url: 'https://github.com/plotlume/plotlume.git',
        directory: 'packages/sdk',
      },
      dependencies: { '@plotlume/contracts': 'workspace:^' },
    });
  });

  it('runs a clean build before either package is packed', () => {
    const contracts = packageJson('../packages/contracts/package.json');
    const sdk = packageJson('../packages/sdk/package.json');
    expect(contracts['scripts']).toMatchObject({ prepack: 'pnpm build' });
    expect(sdk['scripts']).toMatchObject({ prepack: 'pnpm build' });
    expect(contracts['files']).toEqual(['dist', 'README.md', 'LICENSE']);
  });
});
