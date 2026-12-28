const { defineConfig } = require("@playwright/test");

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 60000,
  workers: 2,
  use: {
    baseURL: "http://127.0.0.1:" + (process.env.PORT || "4173"),
    headless: true
  }
});
