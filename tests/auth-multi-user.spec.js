import { test, expect } from "@playwright/test";
import {
  installLoginFixtureAuth,
  FIXTURE_ALT_USER,
  FIXTURE_ALT_PASS,
  MACN_USERNAME_SHA256,
  AUTH_SESSION_KEY,
} from "./helpers/auth.js";

/** Matches hashed `testuser` in installLoginFixtureAuth (test fixture only). */
const FIXTURE_USER = "testuser";
/** Matches hashed `test-fixture-only` in installLoginFixtureAuth (test fixture only). */
const FIXTURE_PASS = "test-fixture-only";

test.describe("Multi-user authentication", () => {
  test("production auth-config defines two users including MaCN digest", async ({
    page,
  }) => {
    await page.goto("/index.html");
    const cfg = await page.evaluate(() => window.STOCKS_AERO_AUTH);
    expect(cfg.users).toHaveLength(2);
    const usernameDigests = cfg.users.map((u) => u.usernameSha256);
    expect(usernameDigests).toContain(MACN_USERNAME_SHA256);
    expect(cfg.usernameSha256).toBe(cfg.users[0].usernameSha256);
    expect(cfg.passwordSha256).toBe(cfg.users[0].passwordSha256);
  });

  test("fixture primary user can sign in", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    await page.locator("#username").fill(FIXTURE_USER);
    await page.locator("#password").fill(FIXTURE_PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);

    const stored = await page.evaluate((key) => sessionStorage.getItem(key), AUTH_SESSION_KEY);
    expect(JSON.parse(stored).username).toBe(FIXTURE_USER);
  });

  test("fixture alternate user can sign in", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    await page.locator("#username").fill(FIXTURE_ALT_USER);
    await page.locator("#password").fill(FIXTURE_ALT_PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);

    const stored = await page.evaluate((key) => sessionStorage.getItem(key), AUTH_SESSION_KEY);
    expect(JSON.parse(stored).username).toBe(FIXTURE_ALT_USER);
  });

  test("verifyCredentials checks all configured users", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    const result = await page.evaluate(async () => {
      const users = window.StocksAeroAuth.getConfiguredUsers(window.STOCKS_AERO_AUTH);
      const primary = await window.StocksAeroAuth.verifyCredentials(
        "testuser",
        "test-fixture-only"
      );
      const alt = await window.StocksAeroAuth.verifyCredentials(
        "fixture-alt-user",
        "fixture-alt-pass"
      );
      const bad = await window.StocksAeroAuth.verifyCredentials(
        "testuser",
        "fixture-alt-pass"
      );
      return { userCount: users.length, primary, alt, bad };
    });
    expect(result.userCount).toBe(2);
    expect(result.primary).toBe(true);
    expect(result.alt).toBe(true);
    expect(result.bad).toBe(false);
  });
});