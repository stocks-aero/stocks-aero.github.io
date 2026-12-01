import { test, expect } from "@playwright/test";

const USER = "admin";
const PASS = "StocksAero2026!";

test.describe("Stocks Aero dashboard", () => {
  test("login guard, dashboard load, core interactions", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await page.goto("/dashboard.html");
    await expect(page).toHaveURL(/\/(index\.html)?$/);

    await page.goto("/index.html");
    await page.locator("#username").fill(USER);
    await page.locator("#password").fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);

    await expect(page.locator("#clock-ny")).not.toHaveText("--:--:--");
    await expect(page.locator("#clock-ny-label")).toHaveText(/US (ET|EST|EDT)/);
    await expect(page.locator("#session-countdown")).not.toContainText("MEL");
    await expect(page.locator("#session-countdown")).not.toContainText("SGT");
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

  test("invalid login shows error", async ({ page }) => {
    await page.goto("/index.html");
    await page.locator("#username").fill("wrong");
    await page.locator("#password").fill("wrong");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.locator("#login-error.visible")).toBeVisible();
  });

  test("password show/hide toggle", async ({ page }) => {
    await page.goto("/index.html");
    const pw = page.locator("#password");
    await expect(pw).toHaveAttribute("type", "password");
    await page.getByRole("button", { name: "Toggle password visibility" }).click();
    await expect(pw).toHaveAttribute("type", "text");
  });
});