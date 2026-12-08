// @ts-check
import { test, expect } from '../../../support/fixtures.js';
import { checkKnownBug } from '../../../support/knownBugs.js';

// Manage Company › Company Setup. Every tab is compared with the company's saved data.
// Read-only: no Save Changes, Apply Changes, Add, Edit, Delete or switch clicks.
// Department/designation/grade card details are covered by organizationSetup.spec.js.

const GB = 1024 ** 3;

test('company setup shows the saved company information, structure, storage and themes', async ({
  api,
  companySetup: setup,
}) => {
  const company = await api.company();
  const [country, state, city, currency, timezone, departments, designations, grades, themes] = await Promise.all([
    api.lookup('country', company.countryId),
    api.lookup('stateprovince', company.stateProvinceId),
    api.lookup('city', company.cityId),
    api.lookup('currency', company.currencyId),
    api.lookup('timezone', company.timezoneId),
    api.departments(),
    api.designations(),
    api.grades(),
    api.themes(),
  ]);

  await setup.goto();

  await test.step('Company Information shows the saved basic details', async () => {
    await expect(setup.tab('Company Information')).toHaveAttribute('aria-selected', 'true');
    await expect(setup.companyNameInput).toHaveValue(company.name);
    await expect(setup.websiteInput).toHaveValue(company.website ?? '');
    await expect(setup.countrySelect).toHaveText(country.name);
    await expect(setup.stateSelect).toHaveText(state.name);
    await expect(setup.citySelect).toHaveText(city.name);
    await expect(setup.streetAddressInput).toHaveValue(company.address);
    await expect(setup.zipCodeInput).toHaveValue(company.postalCode ?? '');
    await expect(setup.phoneCodeSelect).toContainText(company.phoneCode);
    await expect(setup.officialPhoneInput).toHaveValue(company.phone);
    await expect(setup.companyEmailInput).toHaveValue(company.email);
    await expect(setup.previousButton).toBeDisabled();
    await expect(setup.saveChangesButton).toBeEnabled();
  });

  await test.step('Company Information shows the saved currency and time zone', async () => {
    await expect(setup.currencySelect).toHaveText(`${currency.code} ${currency.name} (${currency.symbol})`);
    await expect(setup.timeZoneSelect).toHaveText(`(UTC${timezone.utcOffset}) ${timezone.name}`);
  });

  await test.step('Company Information lists every company location', async () => {
    /** @type {{ locationName: string, address: string }[]} */
    const locations = company.locations ?? [];
    await expect(setup.locationTitles).toHaveCount(locations.length);
    for (const [index, location] of locations.entries()) {
      await checkKnownBug(
        { ticket: 'KAN-260', summary: 'Company Setup location card shows no location name' },
        async () => {
          await expect(setup.locationTitles.nth(index), 'location name').toHaveText(location.locationName, {
            timeout: 5_000,
          });
        },
      );
      await expect(setup.locationAddress(index), `${location.locationName} address`).toHaveText(location.address ?? '');
    }
    await expect(setup.addNewLocationButton).toBeEnabled();
  });

  await test.step('Departments tab lists every department', async () => {
    await setup.openTab('Departments');
    await expect(setup.addDepartmentButton).toBeEnabled();
    await expect(setup.cardTitles).toHaveCount(departments.length);
    for (const { name } of departments) {
      await expect(setup.panel.getByRole('heading', { name, exact: true, level: 3 })).toBeVisible();
    }
  });

  await test.step('Company Structure lists every designation and grade', async () => {
    await setup.openTab('Company Structure');
    await expect(setup.cardTitles).toHaveCount(designations.length);
    await setup.openStructureTab('Grades');
    for (const { code } of grades) await expect(setup.panel.getByText(code, { exact: true })).toBeVisible();
  });

  await test.step('Storage Setup shows the company storage usage', async () => {
    // A new company has 0 totals until the tab is opened and the app recalculates usage.
    await setup.openTab('Storage Setup');
    await expect
      .poll(async () => (await api.storageUsage()).totalStorageBytes, { message: 'storage total is filled in' })
      .toBeGreaterThan(0);
    const storage = await api.storageUsage();
    // Shown as total minus the 10 GB reserved for system processing.
    await expect(setup.availableStorage).toHaveText(`${Math.round(storage.totalStorageBytes / GB - 10)} GB`);
    await expect(setup.panel).toContainText(
      new RegExp(
        `${storage.fileCount} files?\\s*${(storage.totalStorageBytes / GB - 10 - storage.usedStorageBytes / GB).toFixed(2)} GB available`,
      ),
    );
    await expect(setup.recalculateUsageButton).toBeEnabled();
    await expect(setup.externalStorageSwitch).toBeVisible();
  });

  await test.step('Personalize lists the appearance modes and every theme', async () => {
    await setup.openTab('Personalize');
    await expect(setup.lightModeButton).toBeVisible();
    await expect(setup.darkModeButton).toBeVisible();
    await expect(setup.createCustomThemeButton).toBeEnabled();
    // Nothing changed yet, so there is nothing to apply.
    for (const button of await setup.applyChangesButtons.all()) await expect(button).toBeDisabled();
    for (const { name } of themes) await expect(setup.themeCard(name), name).toBeVisible();
  });
});
