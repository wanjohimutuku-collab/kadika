import { expect, test, type Page } from '@playwright/test';
import { UPCOMING, shot, trackConsoleErrors } from './helpers';

const PLAN = `/app/e/${UPCOMING}/billing`;

async function openCheckout(page: Page) {
  await page.goto(PLAN);
  await page.getByRole('button', { name: 'Nunua', exact: true }).first().click();
  await expect(page.getByTestId('buy-submit')).toBeVisible();
}

test('a phone payment ends on the thank-you page, which survives a reload', async ({ page }) => {
  const errors = trackConsoleErrors(page);
  await openCheckout(page);
  await page.getByLabel('Namba ya simu itakayolipa').fill('0754000001');
  await page.getByTestId('buy-submit').click();
  await page.waitForURL(/\/billing\/asante\//);
  const result = page.getByTestId('purchase-result');
  await expect(result).toHaveAttribute('data-state', 'paid');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Asante! Malipo yamepokelewa');
  await expect(page.getByRole('heading', { level: 1 })).toBeInViewport();
  await expect(page.getByTestId('purchase-next')).toBeVisible();
  await shot(page, 'purchase-thanks');
  await page.reload();
  await expect(result).toHaveAttribute('data-state', 'paid');
  expect(errors).toEqual([]);
});

test('a bank or cash order shows its reference, and cancelling it changes the page', async ({
  page,
}) => {
  await openCheckout(page);
  await page.getByText('Benki au taslimu').click();
  await page.getByTestId('buy-submit').click();
  await page.waitForURL(/\/billing\/asante\//);
  const orderUrl = page.url();
  await expect(page.getByTestId('purchase-result')).toHaveAttribute('data-state', 'ordered');
  await expect(page.getByTestId('purchase-reference')).toHaveText(/^HB/);
  await expect(page.getByTestId('purchase-next')).toHaveCount(0);
  await shot(page, 'purchase-ordered');
  await page.getByRole('link', { name: 'Tazama oda zako' }).click();
  await page.getByRole('button', { name: 'Ghairi' }).first().click();
  await expect(page.getByTestId('purchases')).toContainText('Imeghairiwa');
  await page.goto(orderUrl);
  await expect(page.getByTestId('purchase-result')).toHaveAttribute('data-state', 'cancelled');
  await expect(page.getByRole('link', { name: 'Jaribu tena' })).toBeVisible();
});

test('a slow phone payment waits, then turns into the thank-you by itself', async ({ page }) => {
  // The mock pays at once. Keep hold of its state object so the order can be pending, then paid.
  await page.addInitScript(() => {
    const parse = JSON.parse.bind(JSON);
    JSON.parse = (...args: Parameters<typeof JSON.parse>) => {
      const v = parse(...args);
      if (v?.purchases && v?.events) (window as unknown as { mockState: unknown }).mockState = v;
      return v;
    };
  });
  await openCheckout(page);
  await page.getByLabel('Namba ya simu itakayolipa').fill('0754000001');
  await page.getByTestId('buy-submit').click();
  await page.waitForURL(/\/billing\/asante\//);
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('harusi.mock.v1')!);
    Object.assign(s.purchases.at(-1), { status: 'pending', paidAt: null });
    localStorage.setItem('harusi.mock.v1', JSON.stringify(s));
  });
  await page.reload();
  const result = page.getByTestId('purchase-result');
  await expect(result).toHaveAttribute('data-state', 'waiting');
  await expect(page.getByTestId('purchase-next')).toHaveCount(0);
  await page.evaluate(() => {
    const s = (window as unknown as { mockState: { purchases: object[] } }).mockState;
    Object.assign(s.purchases.at(-1)!, { status: 'paid', paidAt: new Date().toISOString() });
  });
  await expect(result).toHaveAttribute('data-state', 'paid');
  await expect(page.getByTestId('purchase-next')).toBeVisible();
});
