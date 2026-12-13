// ESLint (flat config). Basado en el que traía el template react-ts de Vite (create-vite ≤ 8), que en
// la versión 9 pasó a oxlint; la wiki (02-arquitectura) fija ESLint + jsx-a11y + Prettier.
import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier/flat'
import jsxA11y from 'eslint-plugin-jsx-a11y'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default defineConfig([
  globalIgnores(['dist', 'dist-ssr', 'coverage', '.lighthouseci', 'public', 'assets-src']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
      jsxA11y.flatConfigs.recommended,
    ],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
    },
  },
  {
    // I-7: ningún texto escrito a mano en el JSX. Los textos de campaña viven en src/content/ y
    // src/config/site.ts, y las etiquetas visibles de la interfaz en src/content/ui.ts.
    // Los atributos (aria-label, title…) pueden ir en línea (`ignoreProps`).
    files: ['src/**/*.tsx'],
    ignores: ['src/**/__tests__/**', 'src/**/*.test.tsx', 'src/test/**'],
    plugins: { react },
    settings: { react: { version: 'detect' } },
    rules: {
      'react/jsx-no-literals': ['error', { noStrings: true, ignoreProps: true }],
      // Refuerzo de I-5: todo `target="_blank"` exige `rel` con `noreferrer` (que implica `noopener`),
      // también con `href` dinámico; que lleve además `noopener` lo comprueba T-5.
      // No activar `react/forward-ref-uses-ref` ni `react/jsx-filename-extension`: fallan al cargarse
      // con ESLint 10 (ver pnpm-workspace.yaml).
      'react/jsx-no-target-blank': [
        'error',
        { allowReferrer: false, enforceDynamicLinks: 'always', links: true, forms: true },
      ],
    },
  },
  {
    files: ['scripts/**/*.mjs', 'src/test/**/*.mjs', '*.config.js'],
    extends: [js.configs.recommended],
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.node,
    },
  },
  prettier,
])
