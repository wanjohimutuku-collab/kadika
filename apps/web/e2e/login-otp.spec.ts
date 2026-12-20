import { expect, test } from '@playwright/test';
import { OWNER_PHONE } from './helpers';

test.use({ storageState: { cookies: [], origins: [] } });

test.beforeEach(async ({ page, context }) => {
  await context.addCookies([{ name: 'NEXT_LOCALE', value: 'sw', url: 'http://localhost:3100' }]);
  await page.goto('/login');
  await page.getByLabel('Namba ya simu').fill(OWNER_PHONE);
  await page.getByTestId('send-code').click();
  await page.waitForURL(/\/login\/otp/);
});

test('a wrong code gives the boxes back, empty and focused, and a right one signs in', async ({
  page,
}) => {
  const first = page.getByLabel('Tarakimu 1 kati ya 6');
  await expect(page.getByTestId('otp-flower')).toBeAttached();
  await first.fill('111111');
  await expect(page.getByRole('alert').filter({ hasText: 'Namba si sahihi' })).toBeVisible();
  await expect(first).toHaveValue('');
  await expect(first).toBeFocused();
  await expect(page.getByTestId('otp-flower')).toHaveAttribute('data-phase', 'row');
  await first.fill('123456');
  await page.waitForURL(/\/app$/);
});

test('reduced motion keeps the boxes in place and still signs in', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const first = page.getByLabel('Tarakimu 1 kati ya 6');
  await first.fill('111111');
  await expect(page.getByRole('alert').filter({ hasText: 'Namba si sahihi' })).toBeVisible();
  await expect(first).toBeFocused();
  await first.fill('123456');
  await page.waitForURL(/\/app$/);
});
