import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const PATH = "/PT-TV-Aero_rule3/";
const JOURNAL_KEY = "stocksAeroRule3Journal";
const ACCOUNT_KEY = "stocksAeroRule1AccountUsd";
const CSV_HEADER =
  "date,account_id,ticker,action,strike,expiry,contracts,premium,collateral,max_risk,delta,theta,iv,outcome,pnl,emotion,notes";

test.describe("PT-TV-Aero trade journal", () => {
  test("redirects unauthenticated visitors with return param", async ({ page }) => {
    await page.goto(PATH, { waitUntil: "domcontentloaded" });
    expect(new URL(page.url()).searchParams.get("return")).toBe("/PT-TV-Aero_rule3/");
  });

  test.describe("authenticated", () => {
    test.beforeEach(async ({ page }) => {
      await signIn(page);
      await page.goto(PATH);
      await page.evaluate(
        ({ jk, ak }) => {
          localStorage.removeItem(jk);
          localStorage.setItem(ak, "1000000");
        },
        { jk: JOURNAL_KEY, ak: ACCOUNT_KEY }
      );
      await page.reload();
    });

    test("validates required fields before save", async ({ page }) => {
      await page.getByRole("button", { name: "Save trade" }).click();
      await expect(page.locator("#r3-form-errors")).toBeVisible();
      await expect(page.locator("#r3-form-errors")).toContainText(/Ticker/i);
      await page.locator("#r3-ticker").fill("NVDA");
      await page.locator("#r3-strike").fill("130");
      await page.locator("#r3-premium").fill("4");
      await page.locator("#r3-outcome").selectOption("open");
      await page.getByRole("button", { name: "Save trade" }).click();
      await expect(page.locator("#r3-form-errors")).toContainText(/Emotion/i);
    });

    test("adds trade and persists across reload", async ({ page }) => {
      await page.locator("#r3-ticker").fill("TSLA");
      await page.locator("#r3-strike").fill("250");
      await page.locator("#r3-premium").fill("5.5");
      await page.locator("#r3-outcome").selectOption("open");
      await page.locator("#r3-emotion-entry").selectOption("calm");
      await page.locator("#r3-intensity-entry").fill("3");
      await page.getByRole("button", { name: "Save trade" }).click();
      await expect(page.locator("#r3-journal-body")).toContainText("TSLA");
      await page.reload();
      await expect(page.locator("#r3-journal-body")).toContainText("TSLA");
      await expect(page.locator("#r3-stat-trades")).toHaveText("1");
    });

    test("CSV export uses exact header", async ({ page, context }) => {
      await context.grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.locator("#r3-ticker").fill("AAPL");
      await page.locator("#r3-strike").fill("200");
      await page.locator("#r3-premium").fill("3");
      await page.locator("#r3-outcome").selectOption("open");
      await page.locator("#r3-emotion-entry").selectOption("confident");
      await page.getByRole("button", { name: "Save trade" }).click();
      await page.getByRole("button", { name: "Copy CSV export" }).click();
      const clip = await page.evaluate(async () => navigator.clipboard.readText());
      expect(clip.split("\n")[0]).toBe(CSV_HEADER);
    });

    test("shows emotion stats and 2% break flag", async ({ page }) => {
      await page.locator("#r3-ticker").fill("WIN");
      await page.locator("#r3-strike").fill("100");
      await page.locator("#r3-premium").fill("2");
      await page.locator("#r3-max-risk").fill("1300");
      await page.locator("#r3-outcome").selectOption("closed_50");
      await page.locator("#r3-pnl").fill("800");
      await page.locator("#r3-emotion-entry").selectOption("calm");
      await page.getByRole("button", { name: "Save trade" }).click();

      await page.locator("#r3-ticker").fill("BIG");
      await page.locator("#r3-strike").fill("100");
      await page.locator("#r3-premium").fill("2");
      await page.locator("#r3-max-risk").fill("25000");
      await page.locator("#r3-outcome").selectOption("open");
      await page.locator("#r3-emotion-entry").selectOption("anxious");
      await page.getByRole("button", { name: "Save trade" }).click();

      await expect(page.locator("#r3-emotion-stats")).toContainText("calm");
      await expect(page.locator("#r3-stat-breaks")).toHaveText("1");
      await expect(page.locator("#r3-journal-body")).toContainText("2%");
    });

    test("imports pasted line from rule1 format", async ({ page }) => {
      const line =
        "2026-12-08,TV paper,NVDA,sell_cash_secured_put,130,2027-01-15,1,4.2,13000,1300,0.25,-0.05,32,open,,calm,test note";
      await page.locator("#r3-paste-area").fill(line);
      await page.getByRole("button", { name: "Import pasted line" }).click();
      await expect(page.locator("#r3-journal-body")).toContainText("NVDA");
    });
  });
});