// @ts-check

/** Top bar shown on every after-login page: search, attendance action, bell, user menu. */
export class Header {
  /**
   * @param {import('@playwright/test').Page} page
   * @param {string} userName display name of the logged-in user (shown on the user menu)
   */
  constructor(page, userName) {
    // Innermost block holding both the search box and the user menu.
    this.root = page.locator('main div')
      .filter({ has: page.getByPlaceholder('Search Employee...') })
      .filter({ has: page.getByRole('button', { name: userName }) })
      .last();
    this.searchEmployee = this.root.getByPlaceholder('Search Employee...');
    // Attendance action depends on the user's state: Check-In, Check-Out, or Mark Break.
    this.attendanceButton = this.root.getByRole('button', { name: /^(Check-In|Check-Out|Mark Break)$/ });
    this.checkOutButton = this.root.getByRole('button', { name: 'Check-Out', exact: true });
    // Date and time next to Check-Out (only while checked in), e.g. "Thu, Nov 12, 2026 | 10:16 PM".
    this.date = this.root.getByText(/^[A-Z][a-z]{2}, [A-Z][a-z]{2} \d{1,2}, \d{4}$/);
    this.time = this.root.getByText(/^\d{1,2}:\d{2} (AM|PM)$/);
    this.userMenu = this.root.getByRole('button').filter({ hasText: userName });
    // The bell is an icon-only button with no label; it sits right before the user menu.
    this.notificationsBell = this.userMenu.locator('xpath=preceding-sibling::button[1]');
  }
}
