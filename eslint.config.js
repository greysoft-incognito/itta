import eslint from '@eslint/js';
import eslintConfigPrettier from 'eslint-config-prettier';
import pluginVue from 'eslint-plugin-vue';
import prettierConfig from '@vue/eslint-config-prettier';
import vueTsEslintConfig from '@vue/eslint-config-typescript';

export default [
  {
    // `**/` prefixes matter: without them these patterns are root-relative,
    // so `conference-site/dist` and `conference-site/node_modules` were being
    // linted. That is where ~1,400 of the reported "errors" came from, and it
    // is why `pnpm lint` always exited 1 and could never gate anything.
    //
    // conference-site and concept are separate projects that happen to live
    // in this repo; `pnpm lint` means "lint itta". `android` (now `src-capacitor/android`) is the generated
    // Capacitor project — `**/public/**` already covers the bundle `cap sync`
    // copies into it, but there is nothing in the native project worth linting.
    ignores: [
      '**/legacy/**',
      '**/dist/**',
      '**/node_modules/**',
      '**/public/**',
      'conference-site/**',
      'concept/**',
      'android/**',
      'src-capacitor/**',
    ],
  },
  eslint.configs.recommended,
  ...pluginVue.configs['flat/recommended'],
  ...vueTsEslintConfig(),
  prettierConfig,
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-unused-vars': ['warn', { ignorePattern: '^_' }],
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // `checks/` is Node tooling, not browser app code: the runner uses
    // `process`, which the app-facing config rightly treats as undefined.
    files: ['checks/**/*.{mjs,ts}', '*.config.{js,ts}'],
    languageOptions: {
      globals: { process: 'readonly', console: 'readonly', __dirname: 'readonly' },
    },
    rules: {
      // Fixtures cast deliberately incomplete objects to domain types; that
      // is the point of a fixture, not a type hole in the app.
      '@typescript-eslint/no-non-null-assertion': 'off',
    },
  },
  eslintConfigPrettier,
];
