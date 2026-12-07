// @ts-check
import js from '@eslint/js';
import playwright from 'eslint-plugin-playwright';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default [
  { ignores: ['.claude/', 'node_modules/', 'playwright-report/', 'test-results/', 'playwright/', '.playwright-mcp/'] },
  js.configs.recommended,
  {
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: { ...globals.node } },
  },
  {
    files: ['tests/**/*.js'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      // Specs run one flow per test, with test.step sections (see CLAUDE.md).
      'playwright/expect-expect': 'off',
      // Known bugs go through checkKnownBug(); setup data is reused across steps.
      'playwright/no-conditional-in-test': 'off',
      'playwright/no-conditional-expect': 'off',
    },
  },
  // Formatting is Prettier's job.
  prettier,
];
