// @ts-check
const { expect } = require('@playwright/test');

/** "My Profile" page the new agent lands on after the signup (/admin/profile). */
class ProfilePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.heading = page.getByRole('heading', { name: 'My Profile' }).first();
    // "Pending" appears for the account and for every uploaded document; the first one is the account status.
    this.status = page.getByText('Pending', { exact: true }).first();
  }

  async open() {
    await this.page.goto('/admin/profile');
    await this.expectLoaded();
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/admin\/profile/, { timeout: 60 * 1000 });
    await expect(this.heading).toBeVisible({ timeout: 30 * 1000 });
  }

  /** Checks that the data entered during signup is shown on the profile. */
  async expectDetails(data) {
    const { account, agency } = data;
    await expect(this.page.getByText(`${account.firstName} ${account.lastName}`).first()).toBeVisible();
    await expect(this.page.getByText(account.email).first()).toBeVisible();
    await expect(this.page.getByText(`${account.dialCode}${account.phone}`).first()).toBeVisible();
    await expect(this.page.getByText(agency.name).first()).toBeVisible();
    await expect(this.status).toBeVisible();
  }
}

module.exports = { ProfilePage };
