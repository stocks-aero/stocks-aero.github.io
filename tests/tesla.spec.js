import { test, expect } from "@playwright/test";

const USER = "admin";
const PASS = "StocksAero2026!";

async function signIn(page) {
  await page.goto("/index.html");
  await page.locator("#username").fill(USER);
  await page.locator("#password").fill(PASS);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard(\.html)?$/);
}

test.describe("Tesla TSLA page", () => {
  test("auth guard redirects logged-out users", async ({ page }) => {
    await page.goto("/tesla.html", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/(index\.html)?$/);
  });

  test("navigation, controls, builder, copy, console clean", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await signIn(page);

    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Tesla", exact: true }).click();
    await expect(page).toHaveURL(/tesla(\.html)?$/);
    await expect(page.locator("#tesla-heading")).toBeVisible();
    await expect(page.locator("#clock-ny")).not.toHaveText("--:--:--");
    await expect(page.locator("#market-pill")).toBeVisible();

    await page.getByRole("link", { name: "Dashboard" }).click();
    await expect(page).toHaveURL(/dashboard\.html$/);

    const tslaRow = page.locator('#watchlist-body tr[data-symbol="TSLA"]');
    await expect(tslaRow.getByRole("link", { name: "Open TSLA Page" })).toBeVisible();
    await tslaRow.getByRole("link", { name: "Open TSLA Page" }).click();
    await expect(page).toHaveURL(/tesla(\.html)?$/);

    const curlBefore = await page.locator("#snippet-curl").innerText();

    await page.getByRole("button", { name: "Melbourne", exact: true }).click();
    await page.locator('[data-interval="5m"]').click();
    await expect(page.locator('[data-interval="5m"]')).toHaveClass(/active/);
    await expect(page.locator('[data-tz="Australia/Melbourne"]')).toHaveClass(/active/);

    await page.locator('[data-field="RSI"]').check();
    await page.locator("#builder-timeframe").selectOption("1H");
    await expect
      .poll(async () => page.locator("#snippet-curl").innerText())
      .not.toBe(curlBefore);
    await expect(page.locator("#snippet-curl")).toContainText("RSI|60");
    await expect(page.locator("#snippet-curl")).toContainText("NASDAQ:TSLA");

    await page.locator(".guide-builder").getByRole("button", { name: "Copy" }).first().click();
    await expect(page.locator(".guide-builder .btn-copy").first()).toHaveText(/Copied!/);

    const benign = errors.filter(
      (e) =>
        !/tradingview|finnhub|Permissions policy violation|Failed to (load|fetch)|Content Security|widget/i.test(e)
    );
    expect(benign).toEqual([]);
  });

  test("tesla folder redirect", async ({ page }) => {
    await signIn(page);
    await page.goto("/tesla/", { waitUntil: "load" });
    await expect(page).toHaveURL(/\/tesla\.html$/);
  });
});