// @ts-check
const path = require('path');
const { expect } = require('@playwright/test');
const { expectToast, chooseFromMultiSelect } = require('../utils/ui');

/** Step 4 of 4 - "Verification and Preferences" (/register?step=verification). */
class VerificationPreferencesPage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.registrationNumber = page.locator('input[name="business_registration_number"]');
    this.countryPicker = page.getByRole('combobox', { name: 'Preferred Countries' });
    this.certification = page.locator('input[name="certification_details"]');
    this.fileInputs = page.locator('input[type="file"]');
    this.submitButton = page.getByRole('button', { name: 'Submit' });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/step=verification/);
    await expect(this.registrationNumber).toBeVisible();
  }

  async fill(verification) {
    await this.registrationNumber.fill(verification.registrationNumber);
    await chooseFromMultiSelect(this.page, this.countryPicker, verification.preferredCountries);
    for (const type of verification.institutionTypes) {
      await this.page.getByRole('checkbox', { name: type, exact: true }).check();
    }
    await this.certification.fill(verification.certification);
    await this.uploadDocuments(verification.documents);
  }

  /** Puts each document into its own upload box and checks it is listed. */
  async uploadDocuments(files) {
    for (const [index, file] of files.entries()) {
      await this.fileInputs.nth(index).setInputFiles(file);
      await expect(this.page.getByText(path.basename(file)).first()).toBeVisible();
    }
  }

  async submit() {
    await this.submitButton.click();
    const message = await expectToast(this.page, /Registration completed/i, 60 * 1000);
    return message;
  }
}

module.exports = { VerificationPreferencesPage };
