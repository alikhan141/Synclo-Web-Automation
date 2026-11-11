// @ts-check
import { test, expect } from '@playwright/test';
import { SignupPage } from '../pages/SignupPage.js';
import { SetPasswordPage } from '../pages/SetPasswordPage.js';
import { OnboardingPage } from '../pages/OnboardingPage.js';

const OTP_CODE = '555555';

/** Unique data per run; email, phone and company must all be unused. */
function buildCompanyData() {
  const ts = Date.now().toString();
  return {
    fullName: 'QA Tester',
    email: `qa.${ts}@synclotest.com`,
    // Pakistani mobile format (default country +92): 3 followed by 9 digits.
    phone: `3${ts.slice(-9)}`,
    company: `QACorp${ts}`,
    website: `https://qacorp${ts}.com`,
    password: `Qa@${ts.slice(-6)}x`,
  };
}

const companyInformation = {
  streetAddress: '12 Main Boulevard, Gulberg',
  zipCode: '54000',
  state: 'Punjab',
  city: 'Lahore',
};

test.describe('Company onboarding', () => {
  test('new company signs up and completes Company Information', async ({ page }, testInfo) => {
    const data = buildCompanyData();
    await testInfo.attach('company-data', { body: JSON.stringify(data, null, 2), contentType: 'application/json' });

    // Signup on synclo.com
    const signup = new SignupPage(page);
    await signup.goto();
    await signup.enterName(data.fullName);
    await signup.enterContact(data.email, data.phone);
    await signup.enterCompany(data.company, data.website);
    await signup.verifyOtp(OTP_CODE);

    // Redirect to the company's own subdomain, captured at runtime
    const { subdomain, origin } = await signup.waitForCompanySubdomain();
    console.log(`Company URL: ${origin}`);
    await testInfo.attach('company-url', { body: origin, contentType: 'text/plain' });
    expect(subdomain).not.toBe('');
    expect.soft(subdomain, 'subdomain is derived from the company name').toBe(data.company.toLowerCase());

    const setPassword = new SetPasswordPage(page);
    await setPassword.expectLoaded(data.fullName);
    await setPassword.setPassword(data.password);

    // Onboarding wizard, step 1 card: Company Information
    const onboarding = new OnboardingPage(page);
    await onboarding.waitForLoaded();
    expect(new URL(page.url()).origin).toBe(origin);
    await onboarding.closeWelcomeDialog();

    // Values carried over from signup
    await expect(onboarding.companyNameInput).toHaveValue(data.company);
    await expect(onboarding.websiteInput).toHaveValue(data.website.replace(/^https?:\/\//, ''));
    await expect(onboarding.countrySelect).toHaveText('Pakistan');
    await expect(onboarding.officialPhoneInput).toHaveValue(data.phone);
    await expect(onboarding.companyEmailInput).toHaveValue(data.email);

    await onboarding.fillCompanyInformation(companyInformation);
    await onboarding.saveAndContinue();

    // Saved values persist when returning to the card
    await onboarding.openCompanyInformation();
    await expect(onboarding.stateSelect).toHaveText(companyInformation.state);
    await expect(onboarding.citySelect).toHaveText(companyInformation.city);
    await expect(onboarding.streetAddressInput).toHaveValue(companyInformation.streetAddress);
    await expect(onboarding.zipCodeInput).toHaveValue(companyInformation.zipCode);
    await page.pause();
  });
});
