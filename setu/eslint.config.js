module.exports = [{ files: ['**/*.js'], languageOptions: { ecmaVersion: 2023, sourceType: 'commonjs' },
  rules: { 'no-unused-vars': 'error', eqeqeq: 'error', 'no-var': 'error', 'prefer-const': 'error' } },
  { files: ['public/**/*.js'], languageOptions: { sourceType: 'script' } }];
