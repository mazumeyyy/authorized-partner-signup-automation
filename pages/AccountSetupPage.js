// @ts-check
const { expect } = require('@playwright/test');
const { TOAST } = require('../utils/ui');

/** Step 1 of 4 - "Set up your Account" (/register?step=setup). */
class AccountSetupPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.firstName = page.locator('input[name="firstName"]');
    this.lastName = page.locator('input[name="lastName"]');
    this.email = page.locator('input[name="email"]');
    this.phone = page.locator('input[name="phoneNumber"]');
    // The country-code picker and the dial code sit inside the phone field's wrapper.
    this.phoneField = this.phone.locator('xpath=..');
    this.countryCodePicker = this.phoneField.getByRole('combobox');
    this.password = page.locator('input[name="password"]');
    this.confirmPassword = page.locator('input[name="confirmPassword"]');
    this.nextButton = page.getByRole('button', { name: 'Next' });

    this.otpScreen = page.getByRole('heading', { name: 'Email Verification code' }).first();
    this.phoneTakenToast = page.locator(TOAST).filter({ hasText: /mobile number already exists/i });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/step=setup/);
    await expect(this.firstName).toBeVisible();
  }

  /** Picks the country in the phone code picker, e.g. ("Nepal", "+977"). */
  async selectCountryCode(countryName, dialCode) {
    await this.countryCodePicker.click();
    await this.page.getByPlaceholder('Search...').fill(countryName);
    await this.page.getByRole('option', { name: dialCode }).click();
    await expect(this.phoneField).toContainText(dialCode);
  }

  async fill(account) {
    await this.firstName.fill(account.firstName);
    await this.lastName.fill(account.lastName);
    await this.email.fill(account.email);
    await this.selectCountryCode(account.countryName, account.dialCode);
    await this.phone.fill(account.phone);
    await this.password.fill(account.password);
    await this.confirmPassword.fill(account.password);
  }

  /**
   * Clicks Next and waits for the e-mail verification screen.
   * A mobile number can only be registered once, so if the backend says it is
   * taken, a new number is generated and the form is sent again.
   * @param {{ phone: string }} account
   * @param {() => string} newPhoneNumber
   */
  async submit(account, newPhoneNumber, maxAttempts = 3) {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      const tempUser = this.page.waitForResponse(
        (res) => res.url().includes('/api/tempuser/') && res.request().method() === 'POST',
        { timeout: 30 * 1000 },
      ).catch(() => null);
      await this.nextButton.click();
      const res = await tempUser;
      if (res && res.status() === 429) {
        // The backend allows only a few signups per IP in a short time and the UI shows nothing.
        const wait = res.headers()['retry-after'];
        throw new Error(`The site's API refused the signup with 429 Too Many Requests` +
          (wait ? ` - wait ${Math.ceil(Number(wait) / 60)} min and run again` : ''));
      }
      await expect(this.otpScreen.or(this.phoneTakenToast).first()).toBeVisible({ timeout: 30 * 1000 });
      // The site sometimes shows the "mobile number already exists" toast and still
      // moves on to the OTP screen, so trust the screen, not the toast.
      const advanced = await this.otpScreen.waitFor({ state: 'visible', timeout: 15 * 1000 }).then(() => true, () => false);
      if (advanced) return;
      if (!(await this.phone.isVisible())) {
        throw new Error('Step 1 was submitted but neither the OTP screen nor the account form is shown');
      }

      await expect(this.phoneTakenToast).toBeHidden({ timeout: 15 * 1000 });
      account.phone = newPhoneNumber();
      await this.phone.fill(account.phone);
    }
    throw new Error(`The mobile number was rejected as already registered ${maxAttempts} times`);
  }
}

module.exports = { AccountSetupPage };
