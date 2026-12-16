// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat'); // Import Expo's recommended ESLint rules

// Configure ESLint with Expo defaults and custom rules
module.exports = defineConfig([
  expoConfig, // Use Expo's curated ESLint configuration
  {
    ignores: ['dist/*'], // Ignore built/compiled output directory
  },
]);
