import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

const unusedVars = tseslint.plugin.rules['no-unused-vars']

function unusedVarsWithSeverity(warnings) {
  return {
    ...unusedVars,
    create(context) {
      return unusedVars.create(Object.create(context, {
        report: {
          value(diagnostic) {
            const { node } = diagnostic
            let scope = context.sourceCode.getScope(node)
            let variable = scope.set.get(node.name)
            while (!variable && scope.upper) {
              scope = scope.upper
              variable = scope.set.get(node.name)
            }

            const definition = variable?.defs[0]
            const warn = definition?.type === 'Parameter' ||
              (definition?.type === 'Variable' && definition.parent.kind === 'const')
            if (warn === warnings) {
              context.report(diagnostic)
            }
          },
        },
      }))
    },
  }
}

export default defineConfig([
  globalIgnores(['dist']),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      globals: globals.browser,
    },
    plugins: {
      unused: {
        rules: {
          'vars-error': unusedVarsWithSeverity(false),
          'vars-warning': unusedVarsWithSeverity(true),
        },
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': 'off',
      'unused/vars-error': ['error', { args: 'none' }],
      'unused/vars-warning': ['warn', { args: 'all' }],
    },
  },
])
