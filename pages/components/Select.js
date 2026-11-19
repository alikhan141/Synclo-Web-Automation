// @ts-check
import { expect } from '@playwright/test';

/**
 * Picks an option in a Radix select (role=combobox → role=option).
 * Dependent lists can load late, so the list is closed and reopened until the option shows.
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').Locator} trigger the combobox
 * @param {string} option exact option text
 */
export async function selectOption(page, trigger, option) {
  const optionLocator = page.getByRole('option', { name: option, exact: true });
  await expect(trigger).toBeEnabled();
  await expect(async () => {
    if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
    try {
      await expect(optionLocator).toBeVisible({ timeout: 2_000 });
    } catch (error) {
      await page.keyboard.press('Escape');
      throw error;
    }
  }).toPass({ timeout: 20_000 });
  await optionLocator.click();
  await expect(trigger).toHaveText(option);
}
