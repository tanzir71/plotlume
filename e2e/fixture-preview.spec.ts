import { expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
}

async function expectCompactPublicHeader(page: import('@playwright/test').Page) {
  const header = page.locator('.public-header');
  const cta = header
    .getByRole('button', { name: 'Get API key' })
    .or(header.getByRole('link', { name: 'Get API key' }));
  await expect(header).toBeVisible();
  await expect(header.getByRole('combobox', { name: 'Theme' })).toBeVisible();
  await expect(cta).toBeVisible();
  const geometry = await header.evaluate((element) => {
    const action = Array.from(element.querySelectorAll<HTMLElement>('a, button')).find(
      (candidate) => candidate.textContent?.trim() === 'Get API key',
    );
    if (!action) throw new Error('Missing header CTA');
    const actionBox = action.getBoundingClientRect();
    const children = Array.from(element.children).map((child) => {
      const box = child.getBoundingClientRect();
      return { left: box.left, right: box.right };
    });
    return {
      actionHeight: actionBox.height,
      actionWhiteSpace: getComputedStyle(action).whiteSpace,
      actionScrollHeight: action.scrollHeight,
      actionClientHeight: action.clientHeight,
      children,
      viewport: document.documentElement.clientWidth,
    };
  });
  expect(geometry.actionHeight).toBeGreaterThanOrEqual(40);
  expect(geometry.actionHeight).toBeLessThanOrEqual(44);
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
      page.getByRole('heading', { name: 'Make your data impossible to miss.' }),
    ).toBeVisible();
    await expect(page).toHaveTitle('Plotlume — AI Chart API for JSON & CSV');
    const app = page.locator('[data-preview-mode]').first();
    await expect(app).toHaveAttribute('data-preview-mode', 'fixture');
    await expect(app).toHaveAttribute('data-api-access', 'disabled');
    await expect(app).toHaveAttribute('data-billing-access', 'disabled');
    await expect(
      page.getByRole('heading', { name: 'Revenue grew 38% as expansion accelerated' }),
    ).toBeVisible();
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
      ['/', 'Make your data impossible to miss.'],
      ['/docs', 'Create clear charts from one API call'],
      ['/app/playground', 'Create a chart'],
      ['/e/fixture-revenue', 'Revenue grew 38% as expansion accelerated'],
    ] as const) {
      await page.goto(path);
      await expect(page.getByRole('heading', { name: heading })).toBeVisible();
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
    await page.goto('/app/charts');
    await expect(page.getByRole('heading', { name: 'Charts' })).toBeVisible();
    await expect(page.getByText('Monthly revenue gained momentum in Q2')).toBeVisible();
    await page.goto('/app/usage');
    await expect(page.getByRole('heading', { name: 'Usage' })).toBeVisible();
    await expect(page.locator('.balance-card strong')).toHaveText('48 credits');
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
    await expect(page.getByText('50 free trial credits')).toBeVisible();
    await expect(page.getByText('$9')).toBeVisible();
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
      page.getByRole('heading', { name: 'Make your data impossible to miss.' }),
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
    await expect(drawer.getByRole('link', { name: 'Billing' })).toBeFocused();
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
    await page.goto('/app/playground');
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
    const desktopPlayground = page.locator('.desktop-sidebar a[aria-current="page"]');
    await expect(desktopPlayground).toBeVisible();
    await expect(desktopPlayground).toBeFocused();
    await expect(page.getByRole('button', { name: 'Generate chart' })).toBeVisible();
  });
});
