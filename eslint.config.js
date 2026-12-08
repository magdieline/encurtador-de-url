const js = require('@eslint/js');
const stylistic = require('@stylistic/eslint-plugin');
const globals = require('globals');

// Substitui o antigo .eslintrc.js (ESLint 7 + airbnb-base + babel-eslint).
// As regras abaixo recriam as principais regras do airbnb-base que o projeto usava.
module.exports = [
  {
    ignores: ['node_modules/', 'coverage/', 'data/'],
  },
  js.configs.recommended,
  {
    files: ['**/*.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'commonjs',
      globals: { ...globals.node },
    },
    plugins: { '@stylistic': stylistic },
    rules: {
      // Boas práticas (equivalentes do airbnb-base)
      'no-console': 'warn',
      'no-var': 'error',
      'prefer-const': 'error',
      'prefer-template': 'error',
      'prefer-arrow-callback': 'error',
      'arrow-body-style': ['error', 'as-needed'],
      'object-shorthand': ['error', 'methods'],
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      curly: ['error', 'multi-line'],
      'consistent-return': 'error',
      'no-else-return': ['error', { allowElseIf: false }],
      'no-shadow': 'error',
      'no-use-before-define': ['error', { functions: true, classes: true, variables: true }],
      'no-unused-vars': ['error', { vars: 'local', args: 'after-used' }],
      'no-underscore-dangle': ['error', { allow: ['_super', '_lookupFactory', '_id'] }],
      'no-nested-ternary': 'off',
      'no-param-reassign': 'off',
      'no-plusplus': 'off',
      'no-continue': 'off',
      'func-names': 'off',
      'class-methods-use-this': 'off',
      'prefer-promise-reject-errors': 'off',
      'prefer-spread': 'off',

      // Estilo (antes vinha do airbnb-base; agora do @stylistic)
      '@stylistic/indent': ['error', 2],
      '@stylistic/semi': ['error', 'always'],
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
      '@stylistic/comma-dangle': ['error', 'always-multiline'],
      '@stylistic/arrow-parens': ['error', 'as-needed'],
      '@stylistic/max-len': ['error', { code: 141, tabWidth: 2, ignoreComments: true }],
      '@stylistic/no-multiple-empty-lines': ['error', { max: 2, maxEOF: 1 }],
      '@stylistic/no-trailing-spaces': 'error',
      '@stylistic/eol-last': ['error', 'always'],
      '@stylistic/spaced-comment': ['error', 'always', { markers: ['/'] }],
      '@stylistic/newline-per-chained-call': ['error', { ignoreChainWithDepth: 4 }],
      // `list-style` substitui object-curly-spacing e array-bracket-spacing no @stylistic 6
      '@stylistic/list-style': ['error', {
        singleLine: { spacing: 'never' },
        overrides: {
          '{}': { singleLine: { spacing: 'always' } },
        },
      }],
      '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: true }],
      '@stylistic/comma-spacing': 'error',
      '@stylistic/key-spacing': 'error',
      '@stylistic/keyword-spacing': 'error',
      '@stylistic/space-before-blocks': 'error',
      '@stylistic/space-infix-ops': 'error',
      '@stylistic/arrow-spacing': 'error',
      '@stylistic/no-multi-spaces': 'off',
      '@stylistic/padded-blocks': 'off',
      '@stylistic/linebreak-style': 'off',
    },
  },
  {
    files: ['test/**/*.js'],
    languageOptions: {
      globals: { ...globals.mocha },
    },
  },
];
