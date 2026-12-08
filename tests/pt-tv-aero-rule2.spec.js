import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const PATH = "/PT-TV-Aero_rule2/";
const STORAGE_KEY = "stocksAeroRule2Positions";

function futureExpiry(monthsAhead = 2) {
  const d = new Date();
  d.setUTCMonth(d.getUTCMonth() + monthsAhead);
  return d.toISOString().slice(0, 10);
}

test.describe("PT-TV-Aero theta decay tracker", () => {
  test("redirects unauthenticated visitors with return param", async ({ page }) => {
    await page.goto(PATH, { waitUntil: "domcontentloaded" });
    expect(new URL(page.url()).searchParams.get("return")).toBe("/PT-TV-Aero_rule2/");
  });

  test.describe("authenticated", () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page);
    });

  async function clearPositions(page) {
    await page.goto(PATH);
    await page.evaluate((key) => localStorage.removeItem(key), STORAGE_KEY);
    await page.reload();
  }

  test("Black-Scholes theta sanity for a known ATM case", async ({ page }) => {
    await clearPositions(page);
    const result = await page.evaluate(() => {
      const T = 30 / 365;
      const r = 0.045;
      const g = window.StocksAeroRule2.blackScholes(100, 100, T, r, 0.25, true);
      const thetaShort = window.StocksAeroRule2.shortThetaPerDay(100, 100, T, r, 0.25, true);
      return { price: g.price, thetaShort };
    });
    expect(result.price).toBeGreaterThan(2.5);
    expect(result.price).toBeLessThan(3.6);
    expect(result.thetaShort).toBeGreaterThan(0);
    expect(result.thetaShort).toBeLessThan(0.15);
  });

  test("adds position and shows in table", async ({ page }) => {
    await clearPositions(page);
    const expiry = futureExpiry();
    await page.locator("#r2-ticker").fill("NVDA");
    await page.locator("#r2-strike").fill("130");
    await page.locator("#r2-expiry").fill(expiry);
    await page.locator("#r2-premium").fill("3.5");
    await page.locator("#r2-underlying").fill("138");
    await page.locator("#r2-iv").fill("28");
    await page.getByRole("button", { name: "Save position" }).click();
    await expect(page.locator("#r2-positions-body")).toContainText("NVDA");
    await expect(page.locator("#r2-total-theta")).not.toHaveText("—");
  });

  test("persists positions across reload", async ({ page }) => {
    await clearPositions(page);
    const expiry = futureExpiry();
    await page.locator("#r2-ticker").fill("TSLA");
    await page.locator("#r2-strike").fill("250");
    await page.locator("#r2-expiry").fill(expiry);
    await page.locator("#r2-premium").fill("5");
    await page.locator("#r2-underlying").fill("260");
    await page.locator("#r2-iv").fill("32");
    await page.getByRole("button", { name: "Save position" }).click();
    await page.reload();
    await expect(page.locator("#r2-positions-body")).toContainText("TSLA");
  });

  test("flags 50% profit-take when option mark is low enough", async ({ page }) => {
    const expiry = futureExpiry(1);
    await clearPositions(page);
    await page.evaluate(
      ({ expiry, key }) => {
        const positions = [
          {
            id: "p-test-50",
            ticker: "AAPL",
            type: "short_put",
            strike: 100,
            expiry,
            contracts: 1,
            premium: 6,
            entryDate: "2026-12-08",
            underlying: 130,
            iv: 18,
            underlyingUpdatedAt: new Date().toISOString(),
            closed: false,
          },
        ];
        localStorage.setItem(key, JSON.stringify(positions));
      },
      { expiry, key: STORAGE_KEY }
    );
    await page.reload();
    const flagged = await page.evaluate((expiry) => {
      const p = {
        type: "short_put",
        strike: 100,
        expiry,
        underlying: 130,
        iv: 18,
        premium: 6,
        contracts: 1,
      };
      return window.StocksAeroRule2.analyzePosition(p, 0.045).profit50;
    }, expiry);
    expect(flagged).toBe(true);
    await expect(page.locator("#r2-positions-body")).toContainText("50% take");
  });
  });
});