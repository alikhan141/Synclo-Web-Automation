// @ts-check
import { test } from '@playwright/test';

const JIRA = 'https://astrikqa.atlassian.net/browse';

/**
 * Runs a check that is currently broken by a known app bug, without failing the test.
 * The result goes into the report as an annotation:
 *   - still failing  → "known bug" with the ticket link (test stays green)
 *   - passing again  → "known bug fixed?" so the workaround can be removed
 * Use a normal expect() inside `check`, not expect.soft().
 *
 * @param {{ ticket: string | null, summary: string }} bug ticket key like 'KAN-235', or null if not filed yet
 * @param {() => Promise<void>} check
 */
export async function checkKnownBug({ ticket, summary }, check) {
  const ref = ticket ? `${ticket} (${JIRA}/${ticket})` : 'not filed yet';
  const { annotations } = test.info();
  try {
    await check();
    annotations.push({
      type: 'known bug fixed?',
      description: `${summary}: ${ref} no longer reproduces. Remove this workaround.`,
    });
    console.log(`[known bug] ${ticket ?? summary} no longer reproduces`);
  } catch {
    annotations.push({ type: 'known bug', description: `${summary}: ${ref}` });
    console.log(`[known bug] still present: ${summary} (${ticket ?? 'not filed yet'})`);
  }
}
