// @ts-check
const { test, expect } = require('@playwright/test');
const { buildSignupData } = require('../utils/testData');
const { TermsPage } = require('../pages/TermsPage');
const { AccountSetupPage } = require('../pages/AccountSetupPage');

/*
 * Negative checks on the first signup screens. None of them reaches the
 * server's signup endpoint, so they leave no data behind and do not use up
 * the API's signup rate limit. (The wrong-OTP check lives in the main flow,
 * so a run starts only one registration.)
 */

/** @param {import('@playwright/test').Page} page */
async function openAccountSetup(page) {
  const terms = new TermsPage(page);
  await terms.open();
  await terms.acceptTerms();
  await terms.continue();
  const accountSetup = new AccountSetupPage(page);
  await accountSetup.expectLoaded();
  return accountSetup;
}

test.describe('Signup form validation', () => {
  test('cannot continue before accepting the Terms & Conditions', async ({ page }) => {
    const terms = new TermsPage(page);
    await terms.open();
    await expect(terms.agreeCheckbox).not.toBeChecked();

    await terms.continueButton.click();

    await expect(page).not.toHaveURL(/step=setup/);
    await expect(terms.heading).toBeVisible();
  });

  test('required-field errors are shown for an empty account form', async ({ page }) => {
    const accountSetup = await openAccountSetup(page);

    await accountSetup.nextButton.click();

    await expect(page.getByText('First name must be at least 2 characters')).toBeVisible();
    await expect(page.getByText('Last name must be at least 2 characters')).toBeVisible();
    await expect(page.getByText('Invalid email address')).toBeVisible();
    await expect(page.getByText('Password must be at least 8 characters')).toHaveCount(2);
    await expect(accountSetup.otpScreen).toBeHidden();
  });

  test('an invalid e-mail, phone number and password are rejected', async ({ page }) => {
    const accountSetup = await openAccountSetup(page);

    await accountSetup.firstName.fill('Invalid');
    await accountSetup.lastName.fill('Input');
    await accountSetup.email.fill('not-an-email');
    await accountSetup.selectCountryCode('Nepal', '+977');
    await accountSetup.phone.fill('12345');
    await accountSetup.password.fill('abcdefgh');
    await accountSetup.confirmPassword.fill('abcdefgh');
    await accountSetup.nextButton.click();

    // The e-mail field is <input type="email">, so the browser's own check blocks
    // the submit ("Please include an '@' ...") before the app's message can show.
    expect(await accountSetup.email.evaluate((el) => /** @type {HTMLInputElement} */ (el).validity.valid)).toBe(false);
    expect(await accountSetup.email.evaluate((el) => /** @type {HTMLInputElement} */ (el).validationMessage)).toContain('@');
    await expect(page.getByText('Please enter valid phone numbers')).toBeVisible();
    await expect(page.getByText('Password must contain at least one number').first()).toBeVisible();
    await expect(accountSetup.otpScreen).toBeHidden();
  });

  test('mismatched passwords are rejected', async ({ page }) => {
    const accountSetup = await openAccountSetup(page);
    const { account } = buildSignupData('mismatch.check@example.com');

    await accountSetup.fill(account);
    await accountSetup.confirmPassword.fill(`${account.password}x`);
    await accountSetup.nextButton.click();

    await expect(page.getByText('Passwords do not match')).toBeVisible();
    await expect(accountSetup.otpScreen).toBeHidden();
  });
});
