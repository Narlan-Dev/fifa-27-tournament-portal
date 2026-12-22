import js from '@eslint/js';
import globals from 'globals';
import prettier from 'eslint-plugin-prettier/recommended';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';
import { defineConfig, globalIgnores } from 'eslint/config';

export default defineConfig([
  globalIgnores(['dist', 'dist-server', 'node_modules', 'new-home-lp']),
  {
    files: ['server/**/*.ts'],
    extends: [js.configs.recommended, tseslint.configs.recommended, prettier],
    languageOptions: { ecmaVersion: 2023, globals: globals.node },
    rules: { '@typescript-eslint/no-unused-vars': ['error', { vars: 'all', args: 'none' }], 'prettier/prettier': 'warn' }
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [js.configs.recommended, tseslint.configs.recommended, reactHooks.configs.flat.recommended, prettier],
    languageOptions: {
      ecmaVersion: 2023,
      globals: globals.browser
    },
    rules: {
      'no-restricted-imports': ['error', { patterns: ['@mui/*/*/*', '!@mui/material/test-utils/*'] }],
      '@typescript-eslint/no-unused-vars': ['error', { vars: 'all', args: 'none' }],
      'prettier/prettier': 'warn'
    }
  },
  {
    // The domain layer stays framework-free (dependency rule).
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { patterns: ['react*', '@mui/*', 'firebase*', 'framework/*', 'sections/*', 'components/*'] }]
    }
  }
]);
