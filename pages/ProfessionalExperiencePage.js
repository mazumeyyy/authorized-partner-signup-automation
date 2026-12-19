// @ts-check
const { expect } = require('@playwright/test');
const { expectToast } = require('../utils/ui');

/** Step 3 of 4 - "Professional Experience" (/register?step=professional-experience). */
class ProfessionalExperiencePage {
  /** @param {import('@playwright/test').Page} page */
  constructor(page) {
    this.page = page;
    this.yearsPicker = page.getByRole('combobox', { name: 'Years of Experience' });
    this.studentsPerYear = page.locator('input[name="number_of_students_recruited_annually"]');
    this.focusArea = page.locator('input[name="focus_area"]');
    this.successRate = page.locator('input[name="success_metrics"]');
    this.nextButton = page.getByRole('button', { name: 'Next' });
  }

  async expectLoaded() {
    await expect(this.page).toHaveURL(/step=professional-experience/);
    await expect(this.yearsPicker).toBeVisible();
  }

  async fill(experience) {
    await this.yearsPicker.click();
    await this.page.getByRole('option', { name: experience.years, exact: true }).click();
    await expect(this.yearsPicker).toHaveText(experience.years);

    await this.studentsPerYear.fill(experience.studentsPerYear);
    await this.focusArea.fill(experience.focusArea);
    await this.successRate.fill(experience.successRate);

    for (const service of experience.services) {
      await this.page.getByRole('checkbox', { name: service, exact: true }).check();
    }
  }

  async submit() {
    await this.nextButton.click();
    const message = await expectToast(this.page, /Professional Experience Added successfully/i);
    await expect(this.page).toHaveURL(/step=verification/);
    return message;
  }
}

module.exports = { ProfessionalExperiencePage };
