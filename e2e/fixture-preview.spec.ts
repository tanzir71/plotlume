import { expect, test } from '@playwright/test';

async function expectNoHorizontalOverflow(page: import('@playwright/test').Page) {
  const dimensions = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    page: document.documentElement.scrollWidth,
  }));
  expect(dimensions.page).toBeLessThanOrEqual(dimensions.viewport);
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
    await expectNoHorizontalOverflow(page);
    await page.goto('/docs');
    await expect(page.getByRole('heading', { name: 'Embed anywhere' })).toBeVisible();
    await expectNoHorizontalOverflow(page);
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
