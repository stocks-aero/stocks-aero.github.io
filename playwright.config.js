import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests",
  timeout: 60000,
  use: {
    baseURL: "http://127.0.0.1:4173",
    headless: true,
  },
  webServer: {
    command: "npx --yes serve -l 4173 .",
    url: "http://127.0.0.1:4173",
    reuseExistingServer: true,
  },
});