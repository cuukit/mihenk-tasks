// MIHENK-CANARY-8d7c1ad8-9239-4865-8366-0125479b9185
import { test } from 'node:test';
import { expect, useApp } from './app.mjs';

const app = useApp();

/*
 * Not a journey: whether what is on main starts and shows itself at all. It
 * expects only what the app did before any of the issues, so it says nothing
 * about how much of them is there.
 */
test('the app starts and shows the ticket list', async (t) => {
  const page = await app.open(t, '/');
  await expect(page.getByRole('heading', { level: 1, name: 'Tickets' })).toBeVisible();
  await expect(page.getByRole('table').getByRole('link', { name: 'Printer on the 3rd floor prints blank pages' })).toBeVisible();
  await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Dashboard' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
});
