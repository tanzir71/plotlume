# T088: Rewrite the end-to-end fixture tests

<!-- BEGIN GENERATED SCOPE -->
| Field | Value |
|---|---|
| Card | T088 (build), phase 14 |
| Depends on | C13 |
| Effort | high |
| Budget | 3 non-test files, ~300 changed lines, 40 turns, 3 fix attempts |
| Requirements | R21 |

**Create:** none

**Modify:** `e2e/fixture-preview.spec.ts`

**Read only:** none

**Forbidden:** every contract file (`packages/contracts/src/chart-catalog.ts`, `packages/contracts/src/spec-v2.ts`, `packages/contracts/src/palette.ts`, `packages/contracts/src/render-api.ts`), everything under `handover/` except PROGRESS.md and BLOCKED.md.

**Verify** (run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T088`):

1. `pnpm test:e2e:list` -> exit 0, output contains `Total: 11 tests in 1 file`
2. `pnpm exec prettier --check e2e/fixture-preview.spec.ts` -> exit 0
<!-- END GENERATED SCOPE -->

## Goal

The Playwright fixture suite checks the new landing page, chart type and studio routes, a studio publish flow, the library and distribution pages, pricing, and the redesigned header and dashboard on mobile.

## Context

Module e2e. Runs against the fixture preview build. The header CTA is now "Open studio", the mobile drawer's last link is "Buy credits", and the desktop focus target is the Charts link.

## Contracts (do not modify)

This card uses no shared names beyond the read-only files listed in the scope block.

## Current state

- `e2e/fixture-preview.spec.ts` exists; the steps below change it exactly as shown.
- The design foundation in `apps/web/src/design/` (tokens, primitives, samples, thumbnails, `renderPage` test helper) is already in the repo.

## Steps

1. Replace the whole content of `e2e/fixture-preview.spec.ts` with exactly this content:

```ts
import { expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
}

async function expectCompactPublicHeader(page: import('@playwright/test').Page) {
  const header = page.locator('.site-header');
  const cta = header.getByRole('link', { name: 'Open studio' });
  await expect(header).toBeVisible();
  await expect(cta).toBeVisible();
  const geometry = await header.evaluate((element) => {
    const action = Array.from(element.querySelectorAll<HTMLElement>('a')).find(
      (candidate) => candidate.textContent?.trim() === 'Open studio',
    );
    if (!action) throw new Error('Missing header CTA');
    const inner = element.firstElementChild as HTMLElement;
    const children = Array.from(inner.children).map((child) => {
      const box = child.getBoundingClientRect();
      return { left: box.left, right: box.right };
    });
    return {
      actionWhiteSpace: getComputedStyle(action).whiteSpace,
      actionScrollHeight: action.scrollHeight,
      actionClientHeight: action.clientHeight,
      children,
      viewport: document.documentElement.clientWidth,
    };
  });
  expect(geometry.actionWhiteSpace).toBe('nowrap');
  expect(geometry.actionScrollHeight).toBeLessThanOrEqual(geometry.actionClientHeight);
  for (const child of geometry.children) {
    expect(child.left).toBeGreaterThanOrEqual(0);
    expect(child.right).toBeLessThanOrEqual(geometry.viewport);
  }
  await expectNoHorizontalOverflow(page);
}

test.describe('desktop fixture product', () => {
  test.use({ viewport: { width: 1440, height: 1000 } });

  test('homepage presents the approved promise and safe runtime', async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' });
    await page.goto('/');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Charts you can commit.' }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Plotlume — Charts you can commit');
    const app = page.locator('[data-preview-mode]').first();
    await expect(app).toHaveAttribute('data-preview-mode', 'fixture');
    await expect(app).toHaveAttribute('data-api-access', 'disabled');
    await expect(app).toHaveAttribute('data-billing-access', 'disabled');
    await expect(page.getByRole('heading', { name: 'Where Plotlume fits.' })).toBeVisible();
    await page.getByRole('combobox', { name: 'Theme' }).selectOption('system');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await page.evaluate(() => localStorage.getItem('plotlume-theme'))).toBe('system');
    await expectNoHorizontalOverflow(page);
  });

  test('production routes render without React hydration errors or stale metadata', async ({
    page,
  }) => {
    const hydrationErrors: string[] = [];
    page.on('console', (message) => {
      if (
        message.type() === 'error' &&
        /(?:hydration|Minified React error #41[89])/iu.test(message.text())
      ) {
        hydrationErrors.push(message.text());
      }
    });
    page.on('pageerror', (error) => {
      if (/(?:hydration|Minified React error #41[89])/iu.test(error.message)) {
        hydrationErrors.push(error.message);
      }
    });
    await page.addInitScript(() => localStorage.setItem('plotlume-theme', 'dark'));
    await page.emulateMedia({ colorScheme: 'dark' });

    for (const [path, heading] of [
      ['/', 'Charts you can commit.'],
      ['/charts/slope', 'Slope chart'],
      ['/docs', 'Create clear charts from one API call'],
      ['/app/playground', 'Create a chart'],
      ['/app/charts', 'Charts'],
      ['/app/studio', 'Make your first chart'],
      ['/e/fixture-revenue', 'Revenue grew 38% as expansion accelerated'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }

    await page.goto('/app/playground');
    await expect(page).toHaveTitle('Playground — Plotlume');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      'https://plotlume.com/app/playground',
    );
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex,nofollow',
    );
    expect(hydrationErrors).toEqual([]);
  });

  test('playground validates and generates without network or billing', async ({ page }) => {
    await page.goto('/app/playground');
    await page.getByLabel('Prompt').fill('');
    await page.getByRole('button', { name: 'Generate chart' }).click();
    await expect(page.getByRole('alert')).toContainText('prompt');
    await page.getByLabel('Prompt').fill('Show the strongest revenue period');
    await page.getByRole('button', { name: 'Pro' }).click();
    await page.getByRole('button', { name: 'Generate chart' }).click();
    await expect(
      page.getByRole('heading', { name: 'Monthly revenue gained momentum in Q2' }),
    ).toBeVisible();
    await expect(page.getByText('Generated locally — no credits used.')).toBeVisible();
    await page.getByRole('tab', { name: 'Response' }).click();
    await expect(page.getByTestId('result-code')).toContainText('embed_url');
    await page.goto('/app/usage');
    await expect(page.getByRole('heading', { name: 'Usage' })).toBeVisible();
    await expect(page.locator('.balance-card strong')).toHaveText('48 credits');
    await expectNoHorizontalOverflow(page);
  });

  test('studio makes, edits and publishes a sample chart', async ({ page }) => {
    await page.goto('/app/studio');
    await page.getByRole('button', { name: /Weekly signups/ }).click();
    await expect(page.getByText('3 of 3 verified')).toBeVisible();
    await page.getByRole('button', { name: 'Show as bars' }).click();
    await expect(page.getByRole('button', { name: 'Column', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.getByRole('button', { name: 'Publish' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Publish chart' })).toBeVisible();
    await dialog.getByRole('tab', { name: 'Files' }).click();
    await expect(dialog.getByText('weekly-signups.svg', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
  });

  test('chart library and distribution pages render fixture data', async ({ page }) => {
    await page.goto('/app/charts');
    await expect(page.getByRole('heading', { level: 1, name: 'Charts' })).toBeVisible();
    await expect(page.getByText('p95 latency by region')).toBeVisible();
    for (const [path, heading] of [
      ['/app/action', 'Keep charts current with GitHub Actions'],
      ['/app/agents', 'Connect an agent'],
      ['/app/data', 'Data sources'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1, name: heading })).toBeVisible();
    }
    await expectNoHorizontalOverflow(page);
  });

  test('docs and embed expose theme controls and noindex metadata', async ({ page }) => {
    await page.goto('/docs');
    await expect(
      page.getByRole('heading', { name: 'Create clear charts from one API call' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Dark preview' }).click();
    await expect(page.locator('.docs-preview')).toHaveAttribute('data-theme', 'dark');
    await page.goto('/e/fixture-revenue?theme=light');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex,nofollow',
    );
    await page.getByRole('button', { name: 'Use dark theme' }).click();
    await expect(page.getByTestId('embed-root')).toHaveAttribute('data-theme', 'dark');
  });

  test('pricing and stable 404 render approved facts', async ({ page }) => {
    await page.goto('/pricing');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Free to render. Pay for the AI.' }),
    ).toBeVisible();
    await expect(page.getByText('50 free trial credits')).toBeVisible();
    await expect(page.getByText('1,000 credits')).toBeVisible();
    await expect(page.getByText('12,000 credits')).toBeVisible();
    await page.goto('/missing-page');
    await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
  });
});

test.describe('mobile fixture product', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test('homepage and docs remain unclipped', async ({ page }) => {
    await page.goto('/');
    await expect(
      page.getByRole('heading', { level: 1, name: 'Charts you can commit.' }),
    ).toBeVisible();
    const footer = page.getByRole('contentinfo');
    for (const link of ['Privacy', 'Terms', 'Status']) {
      await expect(footer.getByRole('link', { name: link })).toBeVisible();
    }
    await expectNoHorizontalOverflow(page);
    await page.goto('/docs');
    await expect(page.getByRole('heading', { name: 'Embed anywhere' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('public and docs headers keep a one-line CTA inside 320px and 390px viewports', async ({
    page,
  }) => {
    for (const width of [320, 390]) {
      await page.setViewportSize({ width, height: 844 });
      for (const path of ['/', '/docs']) {
        await page.goto(path);
        await expectCompactPublicHeader(page);
      }
    }
  });

  test('dashboard uses a mobile drawer and keeps workbench controls reachable', async ({
    page,
  }) => {
    await page.goto('/app/playground');
    await expect(page.getByRole('button', { name: 'Open navigation' })).toBeVisible();
    const trigger = page.getByRole('button', { name: 'Open navigation' });
    await trigger.click();
    const drawer = page.getByRole('dialog', { name: 'Mobile dashboard navigation' });
    await expect(drawer).toHaveAttribute('aria-modal', 'true');
    await expect(page.locator('.dashboard-main')).toHaveAttribute('inert', '');
    await expect(drawer.getByRole('button', { name: 'Close navigation' })).toBeFocused();
    await page.keyboard.press('Shift+Tab');
    await expect(drawer.getByRole('link', { name: 'Buy credits' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(drawer.getByRole('button', { name: 'Close navigation' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(drawer).toBeHidden();
    await expect(trigger).toBeFocused();

    await trigger.click();
    await expect(drawer.getByRole('link', { name: 'API keys' })).toBeVisible();
    await page.getByRole('button', { name: 'Close navigation' }).first().click();
    await expect(page.getByRole('button', { name: 'Generate chart' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
  });

  test('dashboard releases the modal drawer when resized to desktop', async ({ page }) => {
    await page.goto('/app/charts');
    await page.getByRole('button', { name: 'Open navigation' }).click();
    const drawer = page.getByRole('dialog', { name: 'Mobile dashboard navigation' });
    await expect(drawer).toBeVisible();
    await expect(page.locator('.dashboard-main')).toHaveAttribute('inert', '');

    await page.setViewportSize({ width: 1024, height: 768 });

    await expect(drawer).toBeHidden();
    await expect(page.locator('.dashboard-main')).not.toHaveAttribute('inert', '');
    await expect(page.locator('.dashboard-main')).not.toHaveAttribute('aria-hidden', 'true');
    await expect(page.locator('.desktop-sidebar')).not.toHaveAttribute('inert', '');
    await expect(page.locator('.desktop-sidebar')).not.toHaveAttribute('aria-hidden', 'true');
    const desktopCharts = page.locator('.desktop-sidebar a[aria-current="page"]');
    await expect(desktopCharts).toHaveText('Charts');
    await expect(desktopCharts).toBeFocused();
    await expect(page.getByRole('heading', { level: 1, name: 'Charts' })).toBeVisible();
  });
});
```

2. Run `pnpm exec prettier --write e2e/fixture-preview.spec.ts`.

## Acceptance criteria

- WHEN the fixture preview is used as in "homepage presents the approved promise and safe runtime" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "homepage presents the approved promise and safe runtime", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "production routes render without React hydration errors or stale metadata" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "production routes render without React hydration errors or stale metadata", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "playground validates and generates without network or billing" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "playground validates and generates without network or billing", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "studio makes, edits and publishes a sample chart" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "studio makes, edits and publishes a sample chart", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "chart library and distribution pages render fixture data" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "chart library and distribution pages render fixture data", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "docs and embed expose theme controls and noindex metadata" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "docs and embed expose theme controls and noindex metadata", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "pricing and stable 404 render approved facts" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "pricing and stable 404 render approved facts", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "homepage and docs remain unclipped" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "homepage and docs remain unclipped", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "public and docs headers keep a one-line CTA inside 320px and 390px viewports" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "public and docs headers keep a one-line CTA inside 320px and 390px viewports", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "dashboard uses a mobile drawer and keeps workbench controls reachable" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "dashboard uses a mobile drawer and keeps workbench controls reachable", verify: `pnpm test:e2e:list`)
- WHEN the fixture preview is used as in "dashboard releases the modal drawer when resized to desktop" THE SYSTEM SHALL behave as that Playwright test asserts. (test: "dashboard releases the modal drawer when resized to desktop", verify: `pnpm test:e2e:list`)

## Verify

Run `powershell -NoProfile -ExecutionPolicy Bypass -File handover/verify.ps1 -Card T088`.
The last line must be `GATE PASS T088`. On `GATE FAIL T088 <step>`, open the log the gate names
under `handover/.run/logs/`, fix inside your files only, and rerun.

## Do NOT

- Do not edit any contract file, any file in `apps/web/src/design/`, or anything under `handover/` except PROGRESS.md and BLOCKED.md.
- Do not add dependencies or edit package manifests or lockfiles.
- Do not delete, skip or weaken any test, and do not change an expected value in a test.
- Do not retype the code from memory: copy each block exactly as given, then run prettier as the steps say.
- Do not change `playwright.config.ts`.

## Done when

- `verify.ps1 -Card T088` prints `GATE PASS T088`.
- Only the files in the scope block changed.
- Your report is appended to `handover/PROGRESS.md`.

## Report

Append to `handover/PROGRESS.md` under `## Log`:

```markdown
### T088: Rewrite the end-to-end fixture tests
- Result: GATE PASS | GATE FAIL <step>
- Files changed: <list>
- Commands run: <command> -> <result>
- Deviations: none | <each change you made that this card did not give>
- Learnings: none | <one line>
```
