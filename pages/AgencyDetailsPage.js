// @ts-check
const { expect } = require('@playwright/test');
const { expectToast, chooseFromMultiSelect } = require('../utils/ui');

/** Step 2 of 4 - "Agency Details" (/register?step=details). */
class AgencyDetailsPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.name = page.locator('input[name="agency_name"]');
    this.role = page.locator('input[name="role_in_agency"]');
    this.email = page.locator('input[name="agency_email"]');
    this.website = page.locator('input[name="agency_website"]'); // "https://" is a fixed prefix
    this.address = page.locator('input[name="agency_address"]');
    this.regionPicker = page.locator('form').getByRole('combobox');
    this.nextButton = page.getByRole('button', { name: 'Next' });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/step=details/);
    await expect(this.name).toBeVisible();
  }

  async fill(agency) {
    await this.name.fill(agency.name);
    await this.role.fill(agency.role);
    await this.email.fill(agency.email);
    await this.website.fill(agency.website);
    await this.address.fill(agency.address);
    await chooseFromMultiSelect(this.page, this.regionPicker, agency.regions);
  }

  async submit() {
    await this.nextButton.click();
    const message = await expectToast(this.page, /Agency Details Added Successfully/i);
    await expect(this.page).toHaveURL(/step=professional-experience/);
    return message;
  }
}

module.exports = { AgencyDetailsPage };
