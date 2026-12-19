// @ts-check
const { expect } = require('@playwright/test');

/**
 * Toast notifications on the site are Radix/shadcn toasts: <li role="status">
 * inside the "Notifications (F8)" region. ([data-sonner-toast] is kept in case
 * the site switches to the sonner library.)
 */
const TOAST = 'li[role="status"], [data-sonner-toast]';

/**
 * Waits for a toast notification and returns its text.
 * @param {import('@playwright/test').Page} page
 * @param {string | RegExp} text
 */
async function expectToast(page, text, timeout = 30 * 1000) {
  const toast = page.locator(TOAST).filter({ hasText: text }).first();
  await expect(toast).toBeVisible({ timeout });
  return (await toast.innerText()).trim();
}

/**
 * "Region of Operation" and "Preferred Countries" are custom multi-select
 * popovers: the trigger opens a dialog with clickable rows, and every picked
 * value is shown as a chip inside the trigger.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} trigger
 * @param {string[]} values
 */
async function chooseFromMultiSelect(page, trigger, values) {
  await trigger.click();
  const popover = page.locator('[role="dialog"][data-state="open"]');
  await expect(popover).toBeVisible();

  for (const value of values) {
    await popover.getByText(value, { exact: true }).click();
  }

  await page.keyboard.press('Escape');
  await expect(popover).toBeHidden();
  for (const value of values) {
    await expect(trigger).toContainText(value);
  }
}

module.exports = { TOAST, expectToast, chooseFromMultiSelect };
