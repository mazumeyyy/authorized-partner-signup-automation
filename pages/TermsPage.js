// @ts-check
const { expect } = require('@playwright/test');

/** /register - "Register Your Agency" page where the Terms must be accepted. */
class TermsPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'Register Your Agency' });
    this.agreeCheckbox = page.getByRole('checkbox', { name: /I agree to the/i });
    this.continueButton = page.getByRole('button', { name: 'Continue' });
  }

  async open() {
    await this.page.goto('/register');
    await expect(this.heading).toBeVisible();
  }

  async acceptTerms() {
    await this.agreeCheckbox.check();
    await expect(this.agreeCheckbox).toBeChecked();
  }

  async continue() {
    await this.continueButton.click();
    await expect(this.page).toHaveURL(/\/register\?step=setup/);
  }
}

module.exports = { TermsPage };
