import js from '@eslint/js';
import tseslint from 'typescript-eslint';

// The import rules CLAUDE.md states, enforced (ESLint flat config: a later block's rule replaces an earlier one's,
// so each folder lists every pattern it bans).
const TAURI = {
  group: ['@tauri-apps/*'],
  message: 'Only src/platform talks to Tauri: import from src/platform instead.',
};
const SIM_EXCEPT_PROFILE = {
  regex: '(^|/)sim/(?!v2/elementium/profile$)',
  message: 'The app may import only src/sim/v2/elementium/profile.ts from the sim.',
};
const APP_LAYERS = {
  group: [
    'react',
    'react-dom',
    'react-dom/*',
    '**/ui/**',
    '**/state/**',
    '**/platform/**',
    '**/sim/**',
  ],
  message: 'src/core is pure TypeScript: no React, DOM, store, platform or sim imports.',
};

// One home for the unions: re-declaring Calling or Element drifts from the data (the review found a duplicate Calling).
const NO_REDECLARED_UNIONS = {
  selector: 'TSTypeAliasDeclaration[id.name=/^(Calling|Element)$/]',
  message: 'Import Calling / Element from src/core/config instead of declaring them again.',
};

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['src/ui/**', 'src/state/**', 'src/export/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [TAURI, SIM_EXCEPT_PROFILE] }] },
  },
  {
    files: ['src/**'],
    ignores: ['src/core/config.ts', 'src/sim/**'],
    rules: { 'no-restricted-syntax': ['error', NO_REDECLARED_UNIONS] },
  },
  {
    files: ['src/core/**'],
    rules: { 'no-restricted-imports': ['error', { patterns: [TAURI, APP_LAYERS] }] },
  },
);
