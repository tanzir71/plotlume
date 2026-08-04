import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { describe, expect, it } from 'vitest';

import {
  createPagesReleaseEnvironment,
  pagesBuildVariableNames,
  type PagesEnvironment,
  type PagesEnvironmentMatrix,
} from './build-pages-release';

const productionEnvironment = {
  VITE_PREVIEW_MODE: 'live',
  VITE_API_BASE_URL: 'https://api.plotlume.com',
  VITE_BILLING_ENABLED: 'true',
  VITE_CLERK_PUBLISHABLE_KEY: 'pk_live_usable_public_key',
  VITE_CHECKOUT_STARTER_URL: 'https://checkout.plotlume.com/1000',
  VITE_CHECKOUT_GROWTH_URL: 'https://checkout.plotlume.com/4000',
  VITE_CHECKOUT_SCALE_URL: 'https://checkout.plotlume.com/12000',
  VITE_UNRELATED_VALUE: 'must-not-reach-the-build',
  PATH: 'preserved',
} satisfies NodeJS.ProcessEnv;

const previewEnvironment = {
  ...productionEnvironment,
  VITE_API_BASE_URL: 'https://api-preview.plotlume.com',
  VITE_CLERK_PUBLISHABLE_KEY: 'pk_test_usable_public_key',
  VITE_CHECKOUT_STARTER_URL: 'https://checkout-preview.plotlume.com/1000',
  VITE_CHECKOUT_GROWTH_URL: 'https://checkout-preview.plotlume.com/4000',
  VITE_CHECKOUT_SCALE_URL: 'https://checkout-preview.plotlume.com/12000',
} satisfies NodeJS.ProcessEnv;

function buildVariables(
  environment: Readonly<NodeJS.ProcessEnv>,
): PagesEnvironment['buildVariables'] {
  return Object.fromEntries(
    pagesBuildVariableNames.map((name) => [name, environment[name] ?? '']),
  ) as PagesEnvironment['buildVariables'];
}

const reviewedMatrix: PagesEnvironmentMatrix = {
  local: {
    projectName: 'plotlume-web-local',
    branch: 'local',
    buildVariables: buildVariables(previewEnvironment),
  },
  preview: {
    projectName: 'plotlume-web-preview',
    branch: 'preview',
    buildVariables: buildVariables(previewEnvironment),
  },
  production: {
    projectName: 'plotlume-web-production',
    branch: 'main',
    buildVariables: buildVariables(productionEnvironment),
  },
};

describe('Cloudflare Pages release builds', () => {
  it('keeps only the seven validated Vite variables in a production build', () => {
    const result = createPagesReleaseEnvironment(
      'production',
      productionEnvironment,
      reviewedMatrix,
    );

    expect(result['PATH']).toBe('preserved');
    expect(result['VITE_UNRELATED_VALUE']).toBeUndefined();
    for (const name of pagesBuildVariableNames) {
      expect(result[name]).toBe(productionEnvironment[name]);
    }
  });

  it.each([
    ['missing value', { VITE_CHECKOUT_SCALE_URL: '' }],
    ['placeholder value', { VITE_CHECKOUT_SCALE_URL: 'https://replace-production.invalid/12000' }],
    ['fixture mode', { VITE_PREVIEW_MODE: 'fixture' }],
    ['disabled billing', { VITE_BILLING_ENABLED: 'false' }],
    ['wrong API origin', { VITE_API_BASE_URL: 'https://api-preview.plotlume.com' }],
    ['wrong Clerk environment', { VITE_CLERK_PUBLISHABLE_KEY: 'pk_test_wrong_environment' }],
    ['non-HTTPS checkout', { VITE_CHECKOUT_STARTER_URL: 'http://checkout.plotlume.com/1000' }],
  ])('fails closed for %s', (_label, change) => {
    expect(() =>
      createPagesReleaseEnvironment(
        'production',
        { ...productionEnvironment, ...change },
        reviewedMatrix,
      ),
    ).toThrow();
  });

  it('rejects preview checkout URLs in production and production checkout URLs in preview', () => {
    const previewCheckouts = {
      VITE_CHECKOUT_STARTER_URL: previewEnvironment.VITE_CHECKOUT_STARTER_URL,
      VITE_CHECKOUT_GROWTH_URL: previewEnvironment.VITE_CHECKOUT_GROWTH_URL,
      VITE_CHECKOUT_SCALE_URL: previewEnvironment.VITE_CHECKOUT_SCALE_URL,
    };
    const productionCheckouts = {
      VITE_CHECKOUT_STARTER_URL: productionEnvironment.VITE_CHECKOUT_STARTER_URL,
      VITE_CHECKOUT_GROWTH_URL: productionEnvironment.VITE_CHECKOUT_GROWTH_URL,
      VITE_CHECKOUT_SCALE_URL: productionEnvironment.VITE_CHECKOUT_SCALE_URL,
    };

    expect(() =>
      createPagesReleaseEnvironment(
        'production',
        { ...productionEnvironment, ...previewCheckouts },
        reviewedMatrix,
      ),
    ).toThrow(/reviewed production Pages matrix/u);
    expect(() =>
      createPagesReleaseEnvironment(
        'preview',
        { ...previewEnvironment, ...productionCheckouts },
        reviewedMatrix,
      ),
    ).toThrow(/reviewed preview Pages matrix/u);
  });

  it('keeps deployment blocked while the committed matrix contains provider placeholders', () => {
    expect(() => createPagesReleaseEnvironment('production', productionEnvironment)).toThrow(
      /pages-environments\.json production\./u,
    );
  });

  it('makes both deploy commands rebuild through the validated wrapper', () => {
    const manifest = JSON.parse(
      readFileSync(resolve(import.meta.dirname, '..', 'package.json'), 'utf8'),
    ) as { scripts: Record<string, string> };

    expect(manifest.scripts['deploy:web:preview']).toBe(
      'node scripts/build-pages-release.ts preview --deploy',
    );
    expect(manifest.scripts['deploy:web:production']).toBe(
      'node scripts/build-pages-release.ts production --deploy',
    );
  });
});
