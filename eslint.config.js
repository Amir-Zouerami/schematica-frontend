import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import perfectionist from 'eslint-plugin-perfectionist';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

const browserGlobals = {
  AbortController: 'readonly',
  document: 'readonly',
  fetch: 'readonly',
  Headers: 'readonly',
  localStorage: 'readonly',
  Request: 'readonly',
  Response: 'readonly',
  URL: 'readonly',
  window: 'readonly',
};

/** Layers from the bottom up. Each may import its own and the ones below it. */
const layers = ['shared', 'entities', 'features', 'widgets', 'pages', 'app'];

const boundaries = layers.slice(0, -1).map((layer, index) => ({
  files: [`src/${layer}/**/*.{ts,tsx}`],
  // Tests may build the real implementation they are testing.
  ignores: ['**/*.test.{ts,tsx}'],
  rules: {
    'no-restricted-imports': [
      'error',
      {
        patterns: [
          {
            group: layers.slice(index + 1).map((above) => `@/${above}/**`),
            message: `${layer} must not depend on a layer above it.`,
          },
          {
            group: ['@/entities/*/http*', '@/shared/api/fetchHttpClient'],
            message: 'Depend on the interface; only app/ chooses implementations.',
          },
          { group: ['../*'], message: 'Use the @/ alias.' },
        ],
      },
    ],
    'no-restricted-globals': [
      'error',
      { name: 'fetch', message: 'Go through the HttpClient interface.' },
    ],
  },
}));

export default tseslint.config(
  {
    ignores: ['dist', 'node_modules'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked.map((config) => ({
    ...config,
    files: ['src/**/*.{ts,tsx}'],
  })),
  prettier,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
      globals: browserGlobals,
    },
    plugins: {
      'react-hooks': reactHooks,
      'react-refresh': reactRefresh,
    },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-properties': [
        'error',
        {
          object: 'crypto',
          property: 'randomUUID',
          message: 'Missing over plain HTTP; use randomId from @/shared/lib/randomId.',
        },
      ],
      '@typescript-eslint/no-floating-promises': 'error',
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/consistent-type-imports': ['error', { prefer: 'type-imports' }],
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
    },
  },
  {
    // The dropdown menu re-exports Radix parts, and the route table declares lazy page constants;
    // neither is a component module that hot reload could preserve.
    files: ['src/shared/ui/**', 'src/app/router/routes.tsx'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    files: ['*.config.{js,ts,mjs}'],
    ...tseslint.configs.disableTypeChecked,
  },
  ...boundaries,
  {
    // The one place that speaks HTTP.
    files: ['src/shared/api/fetchHttpClient.ts'],
    rules: { 'no-restricted-globals': 'off' },
  },
  {
    // Every import and export is kept in one predictable order; `eslint --fix` applies it.
    files: ['**/*.{ts,tsx,js,mjs,cjs}'],
    plugins: { perfectionist },
    rules: {
      'perfectionist/sort-imports': ['error', { type: 'natural', internalPattern: ['^@/'] }],
      'perfectionist/sort-named-imports': ['error', { type: 'natural' }],
      'perfectionist/sort-exports': ['error', { type: 'natural' }],
      'perfectionist/sort-named-exports': ['error', { type: 'natural' }],
    },
  },
);
