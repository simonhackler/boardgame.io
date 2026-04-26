import js from '@eslint/js';
import tseslint from '@typescript-eslint/eslint-plugin';
import globals from 'globals';
import jest from 'eslint-plugin-jest';
import react from 'eslint-plugin-react';
import unicorn from 'eslint-plugin-unicorn';
import eslintConfigPrettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';

const codeFiles = ['**/*.{js,mjs,cjs,jsx,ts,tsx}'];
const testFiles = [
  '**/*.{test,spec}.{js,jsx,ts,tsx}',
  '**/__tests__/**/*.{js,jsx,ts,tsx}',
];
const reactFiles = ['**/*.{jsx,tsx}'];
const commonJsFiles = [
  'jest.setup.js',
  'jest-transform-svelte.js',
  'scripts/**/*.js',
  'subpackages.js',
];
const scriptFiles = ['scripts/**/*.js'];

export default defineConfig([
  {
    ignores: [
      '.codex/**',
      'coverage/**',
      'dist/**',
      'docs/**',
      'examples/**',
      'integration/**',
      'node_modules/**',
      'npm/**',
      '.npm/**',
    ],
  },
  {
    files: codeFiles,
    languageOptions: {
      ecmaVersion: 'latest',
      globals: {
        ...globals.browser,
        ...globals.es2024,
        ...globals.node,
      },
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
  },
  js.configs.recommended,
  ...tseslint.configs['flat/recommended'],
  {
    ...react.configs.flat.recommended,
    files: reactFiles,
    settings: {
      react: {
        version: 'detect',
      },
    },
  },
  {
    ...react.configs.flat['jsx-runtime'],
    files: reactFiles,
  },
  {
    ...jest.configs['flat/recommended'],
    files: testFiles,
  },
  {
    ...unicorn.configs['flat/recommended'],
    files: codeFiles,
  },
  eslintConfigPrettier,
  {
    files: commonJsFiles,
    languageOptions: {
      sourceType: 'commonjs',
    },
  },
  {
    files: codeFiles,
    rules: {
      'no-console': 'off',
      'prefer-const': ['error', { destructuring: 'all' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/explicit-module-boundary-types': 'off',
      '@typescript-eslint/no-empty-function': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-namespace': 'off',
      '@typescript-eslint/no-unnecessary-type-constraint': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        {
          args: 'after-used',
          ignoreRestSiblings: true,
          varsIgnorePattern: '^React$',
        },
      ],
      '@typescript-eslint/no-var-requires': 'off',
      'unicorn/consistent-function-scoping': 'off',
      'unicorn/no-array-reverse': 'off',
      'unicorn/no-array-sort': 'off',
      'unicorn/no-array-for-each': 'off',
      'unicorn/no-array-reduce': 'off',
      'unicorn/no-document-cookie': 'off',
      'unicorn/no-fn-reference-in-iterator': 'off',
      'unicorn/no-instanceof-builtins': 'off',
      'unicorn/no-negated-condition': 'off',
      'unicorn/no-null': 'off',
      'unicorn/no-reduce': 'off',
      'unicorn/no-typeof-undefined': 'off',
      'unicorn/no-useless-spread': 'off',
      'unicorn/no-useless-undefined': 'off',
      'unicorn/numeric-separators-style': 'off',
      'unicorn/prefer-at': 'off',
      'unicorn/prefer-class-fields': 'off',
      'unicorn/prefer-code-point': 'off',
      'unicorn/prefer-event-target': 'off',
      'unicorn/prefer-export-from': 'off',
      'unicorn/prefer-global-this': 'off',
      'unicorn/prefer-module': 'off',
      'unicorn/prefer-native-coercion-functions': 'off',
      'unicorn/prefer-node-protocol': 'off',
      'unicorn/prefer-string-raw': 'off',
      'unicorn/prefer-structured-clone': 'off',
      'unicorn/prefer-string-replace-all': 'off',
      'unicorn/prevent-abbreviations': 'off',
      'unicorn/switch-case-braces': 'off',
      'unicorn/throw-new-error': 'off',
    },
  },
  {
    files: commonJsFiles,
    rules: {
      'no-redeclare': 'off',
    },
  },
  {
    files: scriptFiles,
    rules: {
      'unicorn/no-process-exit': 'off',
      'unicorn/no-unreadable-array-destructuring': 'off',
    },
  },
]);
