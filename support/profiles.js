// @ts-check

/**
 * What each kind of account is expected to show, so specs can assert exactly
 * instead of skipping checks when something is missing.
 *
 * @typedef {{
 *   name: string,
 *   myWork: string[],                // sidebar "My Work" items
 *   myEmployment: string[],          // sidebar "My Employment" items
 *   manageMyTeam: string[] | null,   // sidebar "Manage My Team" items (null = not checked)
 *   hasApprovals: boolean,           // "Approvals" in My Work
 *   hasPeopleManager: boolean,       // "People Manager" button on the profile card
 * }} AccountProfile
 */

/** @type {Record<'onboarded' | 'devstaging', AccountProfile>} */
export const PROFILES = {
  // Admin of a company onboarded by automation (checked on CrestridgeOzn, 20 Nov 2026).
  onboarded: {
    name: 'newly onboarded company admin',
    myWork: ['Payroll Management', 'HireHub', 'Resolve', 'ProjectHub', 'Finance Management'],
    myEmployment: ['My Attendance', 'Performance & Conduct', 'Forms & Documents'],
    manageMyTeam: [
      'Team Dashboard',
      'My Team Members',
      'Team Attendance',
      'Performance & Conduct',
      'Team Offboarding',
      'Team Recruitments',
      'Team Learning',
      'Team Tickets',
    ],
    hasApprovals: false,
    hasPeopleManager: false,
  },
  // QA Team user on the devstaging company (checked 13 Nov 2026).
  devstaging: {
    name: 'devstaging QA Team user',
    myWork: ['Payroll Management', 'HireHub', 'Resolve', 'ProjectHub', 'Finance Management', 'Approvals'],
    myEmployment: ['My Attendance', 'Performance & Conduct', 'Forms & Documents'],
    manageMyTeam: null,
    hasApprovals: true,
    hasPeopleManager: true,
  },
};

/**
 * Picks the profile for the logged-in account. Override with PROFILE=onboarded|devstaging.
 * @param {import('./account.js').Account} account
 * @returns {AccountProfile}
 */
export function profileFor(account) {
  const key =
    process.env.PROFILE ?? (new URL(account.url).hostname.startsWith('devstaging.') ? 'devstaging' : 'onboarded');
  const profile = PROFILES[/** @type {'onboarded' | 'devstaging'} */ (key)];
  if (!profile) throw new Error(`Unknown PROFILE "${key}". Use one of: ${Object.keys(PROFILES).join(', ')}`);
  return profile;
}
