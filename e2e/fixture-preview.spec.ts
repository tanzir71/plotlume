import { expect, test } from '@playwright/test';

test('fixture preview renders without live API or billing access', async ({ page }) => {
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'Plotlume' })).toBeVisible();

  const app = page.locator('main');
  await expect(app).toHaveAttribute('data-preview-mode', 'fixture');
  await expect(app).toHaveAttribute('data-api-access', 'disabled');
  await expect(app).toHaveAttribute('data-billing-access', 'disabled');
});
