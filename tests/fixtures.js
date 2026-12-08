import { test as base, expect } from "@playwright/test";

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.route(/gc\.zgo\.at/, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: "/* GoatCounter blocked in Playwright — no network */",
      })
    );
    await use(page);
  },
});

export { expect };