import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const ALL_TICKERS = [
  "SPACEX01",
  "SPACEX03",
  "SPACEX06",
  "SPACEX23",
  "SPACEX80",
  "SPCXUSD.P",
  "SPCXUSDT",
  "SSPCX1!",
];

test.describe("SPACEXXX watchlist section", () => {
  test("redirects unauthenticated visitors from summary and subpage", async ({
    page,
  }) => {
    await page.goto("/SPACEXXX/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/(index\.html)?$/);

    await page.goto("/SPACEXXX/SPACEX01/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/(index\.html)?$/);
  });

  test("summary lists all eight tickers and mounts preview chart host", async ({
    page,
  }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await signIn(page);
    await page.goto("/SPACEXXX/");

    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /SpaceX watchlist/i
    );
    await expect(page.locator("#spacexxx-comparison-table")).toBeVisible();

    for (const ticker of ALL_TICKERS) {
      await expect(
        page.locator(`#spacexxx-comparison-table tr[data-ticker="${ticker}"]`)
      ).toBeVisible();
    }

    await expect(page.locator("#spacexxx-preview-chart-host")).toBeVisible();
    await expect(page.locator("#spacexxx-preview-tv-chart")).toBeAttached();

    await page.waitForTimeout(1500);
    const hasTv =
      (await page.evaluate(() => typeof window.TradingView !== "undefined")) ||
      (await page.locator("#spacexxx-preview-tv-chart iframe").count()) > 0;
    expect(hasTv).toBeTruthy();

    const benign = errors.filter(
      (e) =>
        !/tradingview|finnhub|Permissions policy violation|Failed to (load|fetch)|Content Security|widget/i.test(
          e
        )
    );
    expect(benign).toEqual([]);
  });

  test("symbol subpage renders nav, cards, and TradingView chart container", async ({
    page,
  }) => {
    await signIn(page);
    await page.goto("/SPACEXXX/SPCXUSD-P/");

    await expect(page.locator("#spacexxx-symbol-heading")).toBeVisible();
    await expect(page.getByRole("link", { name: "SpaceX watchlist" })).toBeVisible();
    await expect(page.locator("#spacexxx-snapshot-card")).toContainText(
      /Screenshot snapshot \(2 Dec 2026\)/i
    );
    await expect(page.locator("#spacexxx-reference-card")).toContainText(
      /Reference notes \(pending TradingView MCP verification\)/i
    );
    await expect(page.locator("#spacexxx-mcp-card")).toContainText(
      /pending quota reset/i
    );

    for (const ticker of ALL_TICKERS) {
      await expect(
        page.locator("#spacexxx-ticker-nav").getByRole("link", {
          name: ticker,
          exact: true,
        })
      ).toBeVisible();
    }

    await expect(page.locator("#spacexxx-tv-advanced-chart")).toBeAttached();
    await page.waitForTimeout(1500);
    const hasTv =
      (await page.evaluate(() => typeof window.TradingView !== "undefined")) ||
      (await page.locator("#spacexxx-chart-host iframe").count()) > 0;
    expect(hasTv).toBeTruthy();
  });
});