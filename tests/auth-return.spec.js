import { test, expect } from "@playwright/test";
import {
  installLoginFixtureAuth,
  seedAuthenticatedSession,
} from "./helpers/auth.js";

const FIXTURE_USER = "testuser";
const FIXTURE_PASS = "test-fixture-only";

const PAPER_PATHS = [
  "/MoomooPaper/",
  "/TradingViewPaper/",
  "/BeginnerStockLearner/",
  "/PT-TV-Aero/",
];

async function submitLoginForm(page) {
  await page.locator("#username").fill(FIXTURE_USER);
  await page.locator("#password").fill(FIXTURE_PASS);
  await page.getByRole("button", { name: "Sign in" }).click();
}

test.describe("Post-login return URL", () => {
  for (const path of PAPER_PATHS) {
    test(`login returns to ${path} after gated redirect`, async ({ page }) => {
      await installLoginFixtureAuth(page);
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const u = new URL(page.url());
      const ret = u.searchParams.get("return");
      expect(ret).toBeTruthy();
      expect(decodeURIComponent(ret)).toBe(path);
      const p = u.pathname.replace(/\/$/, "") || "/";
      expect(p === "/" || p.endsWith("index.html")).toBeTruthy();

      await submitLoginForm(page);
      await expect(page).toHaveURL(new RegExp(path.replace(/\//g, "\\/")));
    });
  }

  test("preserves query string and hash on return path", async ({ page }) => {
    await installLoginFixtureAuth(page);
    const target = "/BeginnerStockLearner/?from=dash#notes";
    await page.goto(target, { waitUntil: "domcontentloaded" });
    const ret = new URL(page.url()).searchParams.get("return");
    expect(decodeURIComponent(ret)).toBe(target);

    await submitLoginForm(page);
    await expect(page).toHaveURL(/BeginnerStockLearner\/\?from=dash#notes/);
  });

  test("signed-in user loads gated page without redirect", async ({ page }) => {
    await seedAuthenticatedSession(page);
    await page.goto("/BeginnerStockLearner/");
    await expect(page).toHaveURL(/BeginnerStockLearner/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/reading candles/i);
    await expect(page).not.toHaveURL(/index\.html/);
  });

  test("login without return param still goes to dashboard", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    await submitLoginForm(page);
    await expect(page).toHaveURL(/dashboard(\.html)?$/);
  });

  test("rejects open redirect return=//evil.example and falls back to dashboard", async ({
    page,
  }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html?return=%2F%2Fevil.example");
    await page.locator("#username").fill(FIXTURE_USER);
    await page.locator("#password").fill(FIXTURE_PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);
  });

  test("rejects absolute URL in return param", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto(
      `/index.html?return=${encodeURIComponent("https://evil.example/phish")}`
    );
    await page.locator("#username").fill(FIXTURE_USER);
    await page.locator("#password").fill(FIXTURE_PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);
  });

  test("sanitizeReturnPath helper rejects unsafe paths", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    const results = await page.evaluate(() => {
      const { sanitizeReturnPath } = window.StocksAeroAuth;
      return {
        ok: sanitizeReturnPath("/BeginnerStockLearner/"),
        slash: sanitizeReturnPath("//evil.example"),
        abs: sanitizeReturnPath("https://evil.example"),
        rel: sanitizeReturnPath("BeginnerStockLearner/"),
      };
    });
    expect(results.ok).toBe("/BeginnerStockLearner/");
    expect(results.slash).toBeNull();
    expect(results.abs).toBeNull();
    expect(results.rel).toBeNull();
  });
});