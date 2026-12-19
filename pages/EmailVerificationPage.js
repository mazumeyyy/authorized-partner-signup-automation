// @ts-check
const { expect } = require('@playwright/test');
const { expectToast } = require('../utils/ui');

/** "Email Verification code" screen shown after step 1 is submitted. */
class EmailVerificationPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Email Verification code' }).first();
    // The six boxes are backed by a single one-time-code input.
    this.otpInput = page.locator('input[autocomplete="one-time-code"]');
    this.verifyButton = page.getByRole('button', { name: 'Verify Code' });
    this.resendCode = page.getByText('Resend Code', { exact: true });
  }

  async expectLoaded() {
    await expect(this.heading).toBeVisible();
    await expect(this.otpInput).toBeAttached();
  }

  /** @param {string} otp */
  async enterOtp(otp) {
    await this.otpInput.fill(otp);
    try {
      await expect(this.otpInput).toHaveValue(otp, { timeout: 3000 });
    } catch {
      // Fallback: type the digits one by one like a person would.
      await this.otpInput.clear();
      await this.otpInput.pressSequentially(otp, { delay: 80 });
      await expect(this.otpInput).toHaveValue(otp);
    }
  }

  async verify() {
    await this.verifyButton.click();
    const message = await expectToast(this.page, /account has been created successfully/i);
    await expect(this.page).toHaveURL(/step=details/);
    return message;
  }

  /** Enters a wrong code and checks that it is refused. */
  async expectWrongOtpRejected(wrongOtp) {
    await this.enterOtp(wrongOtp);
    await this.verifyButton.click();
    const message = await expectToast(this.page, /Invalid OTP/i);
    await expect(this.page).not.toHaveURL(/step=details/);
    await expect(this.heading).toBeVisible();
    return message;
  }

  /** Asks for a new code (the link is enabled once its 60 s countdown ends). */
  async requestNewCode() {
    await this.resendCode.click({ timeout: 70 * 1000 });
  }
}

module.exports = { EmailVerificationPage };
