import { test, expect } from "@playwright/test";
import {
  installLoginFixtureAuth,
  seedAuthenticatedSession,
  AUTH_SESSION_KEY,
} from "./helpers/auth.js";

/** Matches hashed `testuser` in installLoginFixtureAuth (test fixture only). */
const FIXTURE_USER = "testuser";
/** Matches hashed `test-fixture-only` in installLoginFixtureAuth (test fixture only). */
const FIXTURE_PASS = "test-fixture-only";

test.describe("Stocks Aero dashboard", () => {
  test("login guard, dashboard load, core interactions", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/dashboard.html");
    const loginReturn = decodeURIComponent(
      new URL(page.url()).searchParams.get("return") || ""
    );
    expect(loginReturn).toMatch(/\/dashboard(\.html)?$/);

    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    await page.locator("#username").fill(FIXTURE_USER);
    await page.locator("#password").fill(FIXTURE_PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);

    await expect(page.locator("#clock-ny")).not.toHaveText("--:--:--");
    await expect(page.locator("#clock-mel")).not.toHaveText("--:--:--");
    await expect(page.locator("#clock-sg")).not.toHaveText("--:--:--");
    await expect(page.locator("#market-pill")).toBeVisible();

    await page.getByRole("button", { name: "AUD" }).click();
    await page.getByRole("button", { name: "Refresh quotes" }).click();
    await expect(page.locator("#watchlist-body tr")).toHaveCount(10);

    await page.locator("#watchlist-body tr").first().click();
    await expect(page.locator("#ticker-drawer")).toHaveClass(/open/);
    await page.locator("#drawer-close").click();

    await page.getByPlaceholder("Ticker").fill("AAPL");
    await page.getByRole("button", { name: "Add" }).click();
    await expect(page.locator("#watchlist-body tr")).toHaveCount(10);

    await page.getByRole("button", { name: "Sign out" }).click();
    await expect(page).toHaveURL(/\/(index\.html)?$/);

    const benign = errors.filter(
      (e) =>
        !/tradingview|finnhub|Permissions policy violation|Failed to (load|fetch)/i.test(e)
    );
    expect(benign).toEqual([]);
  });

  test("fixture login succeeds with valid credentials", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    await page.locator("#username").fill(FIXTURE_USER);
    await page.locator("#password").fill(FIXTURE_PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);
  });

  test("invalid login shows error", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    await page.locator("#username").fill("wrong");
    await page.locator("#password").fill("wrong");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("#login-error.visible")).toBeVisible();
  });

  test("remember-me persists session in localStorage", async ({ page }) => {
    await installLoginFixtureAuth(page);
    await page.goto("/index.html");
    await page.locator("#username").fill(FIXTURE_USER);
    await page.locator("#password").fill(FIXTURE_PASS);
    await page.locator("#remember").check();
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);

    const stored = await page.evaluate((key) => localStorage.getItem(key), AUTH_SESSION_KEY);
    expect(stored).toBeTruthy();
    const data = JSON.parse(stored);
    expect(data.status).toBe("authenticated");
    expect(data.remember).toBe(true);
    expect(data.username).toBe(FIXTURE_USER);

    await page.reload();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);
  });

  test("seeded sessionStorage unlocks dashboard without login form", async ({ page }) => {
    await seedAuthenticatedSession(page, { remember: false });
    await page.goto("/dashboard.html");
    await expect(page).toHaveURL(/dashboard(\.html)?$/);
    await expect(page.locator("#watchlist-body tr")).toHaveCount(10);
  });

  test("password show/hide toggle", async ({ page }) => {
    await page.goto("/index.html");
    const pw = page.locator("#password");
    await expect(pw).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Toggle password visibility" }).click();
    await expect(pw).toHaveAttribute("type", "text");
  });
});