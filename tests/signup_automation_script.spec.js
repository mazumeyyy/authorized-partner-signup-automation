// @ts-check
const { test, expect } = require('@playwright/test');
const { TempMailbox } = require('../utils/tempMail');
const { buildSignupData, randomNepalMobile } = require('../utils/testData');
const { TermsPage } = require('../pages/TermsPage');
const { AccountSetupPage } = require('../pages/AccountSetupPage');
const { EmailVerificationPage } = require('../pages/EmailVerificationPage');
const { AgencyDetailsPage } = require('../pages/AgencyDetailsPage');
const { ProfessionalExperiencePage } = require('../pages/ProfessionalExperiencePage');
const { VerificationPreferencesPage } = require('../pages/VerificationPreferencesPage');
const { ProfilePage } = require('../pages/ProfilePage');
const { LoginPage } = require('../pages/LoginPage');

/*
 * End-to-end signup on https://authorized-partner.vercel.app/register
 *
 *   Terms & Conditions
 *   -> Step 1: Set up your account   -> e-mail OTP verification
 *   -> Step 2: Agency details
 *   -> Step 3: Professional experience
 *   -> Step 4: Verification & preferences (with document upload)
 *   -> "My Profile" page, then log out and log back in with the new account
 *
 * No manual input is needed: test data is generated for every run and the
 * OTP is read from a disposable inbox through the mail.tm API.
 */

test.describe('Authorized Partner - agent signup', () => {
  test('a new agent completes the full signup flow with no manual steps', async ({ page }, testInfo) => {
    const startedAt = Date.now();
    const timeline = []; // when each step started; used for the demo video captions

    /** Runs a named test step and remembers when it started. */
    const step = (title, body) =>
      test.step(title, async () => {
        timeline.push({ title, startMs: Date.now() - startedAt });
        await body();
      });

    /** Full-page screenshot attached to the HTML report. */
    const capture = async (name) =>
      testInfo.attach(name, { body: await page.screenshot({ fullPage: true }), contentType: 'image/png' });

    /** @type {TempMailbox} */
    let mailbox;
    await step('Create a disposable inbox for the OTP e-mail', async () => {
      mailbox = await TempMailbox.create();
    });
    const data = buildSignupData(mailbox.address);
    const toasts = {};
    let otpEmail;

    try {
      await step('Open the signup page and accept the Terms & Conditions', async () => {
        const terms = new TermsPage(page);
        await terms.open();
        await terms.acceptTerms();
        await capture('01-terms-accepted');
        await terms.continue();
      });

      await step('Step 1 - Set up your account', async () => {
        const accountSetup = new AccountSetupPage(page);
        await accountSetup.expectLoaded();
        await accountSetup.fill(data.account);
        await capture('02-account-details');
        await accountSetup.submit(data.account, randomNepalMobile);
      });

      await step('Verify the e-mail with the OTP from the inbox', async () => {
        const verification = new EmailVerificationPage(page);
        await verification.expectLoaded();
        try {
          otpEmail = await mailbox.waitForOtp({ timeoutMs: 90 * 1000 });
        } catch {
          // Mail can be slow: ask for a new code once and wait again.
          await verification.requestNewCode();
          otpEmail = await mailbox.waitForOtp({ timeoutMs: 90 * 1000 });
        }
        await verification.enterOtp(otpEmail.otp);
        await capture('03-otp-entered');
        toasts.otp = await verification.verify();
      });

      await step('Step 2 - Agency details', async () => {
        const agency = new AgencyDetailsPage(page);
        await agency.expectLoaded();
        await agency.fill(data.agency);
        await capture('04-agency-details');
        toasts.agency = await agency.submit();
      });

      await step('Step 3 - Professional experience', async () => {
        const experience = new ProfessionalExperiencePage(page);
        await experience.expectLoaded();
        await experience.fill(data.experience);
        await capture('05-professional-experience');
        toasts.experience = await experience.submit();
      });

      await step('Step 4 - Verification and preferences (with documents)', async () => {
        const preferences = new VerificationPreferencesPage(page);
        await preferences.expectLoaded();
        await preferences.fill(data.verification);
        await capture('06-verification-and-preferences');
        toasts.registration = await preferences.submit();
      });

      await step('Land on the new profile with the submitted details', async () => {
        const profile = new ProfilePage(page);
        await profile.expectLoaded();
        await profile.expectDetails(data);
        await capture('07-profile-created');
      });

      await step('Log out and log back in with the new credentials', async () => {
        await page.getByText('Logout', { exact: true }).filter({ visible: true }).first().click();
        await page.getByRole('button', { name: 'Logout', exact: true }).last().click();

        const login = new LoginPage(page);
        await login.expectLoaded();
        await login.login(data.account.email, data.account.password);
        await expect(page).not.toHaveURL(/\/login/, { timeout: 30 * 1000 });

        // Wherever the login lands (dashboard or profile), open the profile and check it is the new agent.
        const profile = new ProfilePage(page);
        await profile.open();
        await expect(page.getByText(`${data.account.firstName} ${data.account.lastName}`).first()).toBeVisible();
        await capture('08-logged-in-again');
      });
    } finally {
      await mailbox.dispose();
    }

    const account = {
      name: `${data.account.firstName} ${data.account.lastName}`,
      email: data.account.email,
      password: data.account.password,
      phone: `${data.account.dialCode} ${data.account.phone}`,
      agency: data.agency.name,
      inbox: mailbox.provider,
      otpEmail: { from: otpEmail.from, subject: otpEmail.subject, arrivedAfterSeconds: +(otpEmail.waitedMs / 1000).toFixed(1) },
      toasts,
      totalSeconds: +((Date.now() - startedAt) / 1000).toFixed(1),
    };
    await testInfo.attach('registered-account.json', { body: JSON.stringify(account, null, 2), contentType: 'application/json' });
    await testInfo.attach('step-timeline.json', { body: JSON.stringify(timeline, null, 2), contentType: 'application/json' });

    console.log(
      `\nRegistered ${account.name} <${account.email}> | ${account.phone} | "${account.agency}"` +
        `\nOTP e-mail arrived after ${account.otpEmail.arrivedAfterSeconds}s | whole flow took ${account.totalSeconds}s\n`,
    );
  });
});
