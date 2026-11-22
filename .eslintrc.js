module.exports = {
  root: true,
  env: {
    browser: true,
    es2021: true,
    node: true,
  },
  parserOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    ecmaFeatures: {
      jsx: true,
    },
  },
  ignorePatterns: [
    "node_modules/",
    ".expo/",
    "dist/",
    "supabase/functions/",
    "*.config.js",
  ],
  rules: {
    "no-unused-vars": "off",
    "no-undef": "off",
  },
};
