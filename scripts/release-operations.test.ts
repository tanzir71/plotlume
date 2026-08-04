import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '..');
const read = (path: string) => readFileSync(resolve(root, path), 'utf8');

describe('release operations documentation', () => {
  it('states the implemented billing lifecycle and failure recovery', () => {
    const billing = read('docs/billing-operations.md');
    for (const fact of [
      '10 minutes',
      'input tokens + (2 × output tokens)',
      '8,192',
      'Flash: 1×',
      'Pro: 4×',
      'three provider calls',
      '50 trial credits',
      '1,000',
      '4,000',
      '12,000',
      'HMAC',
      'idempotent',
      'negative balance',
      'generation is blocked',
      'credit_ledger',
      'orders',
    ]) {
      expect(billing, `missing billing fact: ${fact}`).toContain(fact);
    }
  });

  it('states raw-input non-retention and exact operational limits', () => {
    const privacy = read('docs/privacy.md');
    const publicCopy = read('apps/web/src/pages/InformationPage.tsx');
    const performance = read('docs/performance.md');
    const retention =
      'Successful-request prompts and raw input rows are processed in memory and are not stored in D1 or written to application logs.';

    expect(privacy).toContain(retention);
    expect(publicCopy).toContain(retention);
    expect(privacy).toContain(
      'transformed chart data, chart specification, insight card, and theme',
    );
    for (const fact of ['128 KiB', '1,000 rows', '50 columns', '1,000 characters']) {
      expect(performance, `missing limit: ${fact}`).toContain(fact);
    }
    expect(performance).toContain('5 generations per minute');
    expect(performance).toContain('30 generations per minute');
    expect(performance).toContain('45 seconds');
    expect(performance).toContain('120 seconds');
    expect(performance).toContain('8 ms p95');
    expect(performance).toContain('128 KiB and 1,000 rows');
  });
});

describe('Cloudflare environment configuration', () => {
  it('defines an explicit local, preview, and production Pages build matrix', () => {
    type PagesEnvironment = { projectName: string; buildVariables: Record<string, string> };
    const matrix = JSON.parse(read('apps/web/pages-environments.json')) as {
      local: PagesEnvironment;
      preview: PagesEnvironment;
      production: PagesEnvironment;
    };
    expect(Object.keys(matrix)).toEqual(['local', 'preview', 'production']);
    expect(matrix.local.projectName).toBe('plotlume-web-local');
    expect(matrix.preview.projectName).toBe('plotlume-web-preview');
    expect(matrix.production.projectName).toBe('plotlume-web-production');
    for (const environment of Object.values(matrix)) {
      expect(Object.keys(environment.buildVariables).sort()).toEqual([
        'VITE_API_BASE_URL',
        'VITE_BILLING_ENABLED',
        'VITE_CHECKOUT_GROWTH_URL',
        'VITE_CHECKOUT_SCALE_URL',
        'VITE_CHECKOUT_STARTER_URL',
        'VITE_CLERK_PUBLISHABLE_KEY',
        'VITE_PREVIEW_MODE',
      ]);
      expect(JSON.stringify(environment)).not.toMatch(/(?:secret|private[_-]?key|signing)/i);
    }
  });

  it('does not advertise or bind unused R2 storage', () => {
    const releaseFiles = [
      'README.md',
      'apps/api/src/app.ts',
      'apps/api/wrangler.jsonc',
      'docs/architecture.md',
      'docs/deployment-cloudflare.md',
      'docs/security.md',
    ];
    for (const file of releaseFiles) {
      expect(read(file), `unused R2 reference in ${file}`).not.toMatch(
        /(?:r2_buckets|R2Bucket|CHART_ASSETS|R2 buckets?|D1\/R2)/i,
      );
    }
  });

  it('runs the package consumer and enforced CPU budget as CI release gates', () => {
    const workflow = read('.github/workflows/ci.yml');
    expect(workflow).toContain('- run: pnpm test:package-consumer');
    expect(workflow).toContain('- run: pnpm test:worker-cpu');
    expect(workflow.indexOf('pnpm test:package-consumer')).toBeLessThan(
      workflow.indexOf('pnpm test:worker-cpu'),
    );
  });
});
