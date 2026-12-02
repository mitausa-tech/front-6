// ESLint (flat config): preporučena pravila + React + react-hooks (zamjena za lint koji je imao CRA).
const js = require('@eslint/js');
const globals = require('globals');
const react = require('eslint-plugin-react');
const reactHooks = require('eslint-plugin-react-hooks');

module.exports = [
  { ignores: ['build/', 'node_modules/', 'tests/.tmp/', 'wordpress/'] },
  js.configs.recommended,
  {
    files: ['src/**/*.{js,jsx}'],
    plugins: { react, 'react-hooks': reactHooks },
    languageOptions: { ecmaVersion: 'latest', sourceType: 'module', globals: globals.browser, parserOptions: { ecmaFeatures: { jsx: true } } },
    settings: { react: { version: 'detect' } },
    rules: {
      ...react.configs.recommended.rules,
      ...react.configs['jsx-runtime'].rules,
      ...reactHooks.configs.recommended.rules,
      'react/prop-types': 'off', // projekt ne koristi PropTypes
    },
  },
  { files: ['server.js', 'eslint.config.js'], languageOptions: { sourceType: 'commonjs', globals: globals.node } },
  { files: ['vite.config.js'], languageOptions: { sourceType: 'module', globals: globals.node } },
  { files: ['tests/**/*.mjs'], languageOptions: { sourceType: 'module', globals: { ...globals.node, ...globals.browser } } },
];
