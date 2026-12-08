// @ts-check
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';

/** Written by the onboarding test when a company finishes onboarding (gitignored). */
export const LATEST_COMPANY_FILE = 'playwright/.auth/latest-company.json';

/** Login session saved by tests/setup/auth.setup.js and loaded by the 'app' project (gitignored). */
export const AUTH_FILE = 'playwright/.auth/qa.json';

/**
 * @typedef {{ url: string, username: string, password: string, fullName: string,
 *   company?: string, onboardedAt?: string, source: 'latest' | 'env' }} Account
 */

/**
 * The account the after-login tests log in with.
 * Default: the last company onboarded by automation; falls back to .env.
 * Force one with ACCOUNT=latest or ACCOUNT=env.
 * @returns {Account}
 */
export function resolveAccount() {
  const source = process.env.ACCOUNT ?? (existsSync(LATEST_COMPANY_FILE) ? 'latest' : 'env');
  if (source === 'latest') {
    if (!existsSync(LATEST_COMPANY_FILE)) {
      throw new Error(`ACCOUNT=latest but ${LATEST_COMPANY_FILE} doesn't exist. Run the onboarding test first.`);
    }
    return { ...JSON.parse(readFileSync(LATEST_COMPANY_FILE, 'utf8')), source: 'latest' };
  }
  const { SYNCLO_URL, SYNCLO_USERNAME, SYNCLO_PASSWORD, SYNCLO_FULL_NAME } = process.env;
  if (!SYNCLO_URL || !SYNCLO_USERNAME || !SYNCLO_PASSWORD) {
    throw new Error('Set SYNCLO_URL, SYNCLO_USERNAME and SYNCLO_PASSWORD in .env (copy .env.example).');
  }
  return {
    url: SYNCLO_URL.replace(/\/+$/, ''),
    username: SYNCLO_USERNAME,
    password: SYNCLO_PASSWORD,
    fullName: SYNCLO_FULL_NAME ?? 'QA Team',
    source: 'env',
  };
}

/**
 * Saves a fully onboarded company so the after-login tests use it next.
 * @param {Omit<Account, 'source' | 'onboardedAt'>} account
 */
export function saveLatestCompany(account) {
  mkdirSync(path.dirname(LATEST_COMPANY_FILE), { recursive: true });
  const record = { ...account, onboardedAt: new Date().toISOString() };
  writeFileSync(LATEST_COMPANY_FILE, `${JSON.stringify(record, null, 2)}\n`);
}
