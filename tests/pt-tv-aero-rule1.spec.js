import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const PATH = "/PT-TV-Aero_rule1/";
const USER_EDITED_KEY = "stocksAeroRule1UserEdited";

async function freshGate(page) {
  await page.goto(PATH);
  await page.evaluate((key) => localStorage.removeItem(key), USER_EDITED_KEY);
  await page.reload();
}

test.describe("PT-TV-Aero 2% risk gate", () => {
  test("redirects unauthenticated visitors with return param", async ({ page }) => {
    await page.goto(PATH, { waitUntil: "domcontentloaded" });
    const u = new URL(page.url());
    expect(u.searchParams.get("return")).toBe("/PT-TV-Aero_rule1/");
  });

  test("prefills PASS sample on first visit with badge", async ({ page }) => {
    await signIn(page);
    await freshGate(page);
    await expect(page.locator("#r1-sample-badge")).toBeVisible();
    await expect(page.locator("#r1-ticker")).toHaveValue("TSLA");
    await expect(page.locator("#r1-strike")).toHaveValue("400");
    await expect(page.locator("#r1-verdict")).toHaveText("PASS");
    await expect(page.locator("#r1-out-total-risk")).toContainText("5,200");
  });

  test("sample badge hides after user edits a field", async ({ page }) => {
    await signIn(page);
    await freshGate(page);
    await expect(page.locator("#r1-sample-badge")).toBeVisible();
    await page.locator("#r1-ticker").fill("AAPL");
    await expect(page.locator("#r1-sample-badge")).toBeHidden();
  });

  test("Load BLOCK sample shows BLOCK verdict", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await page.getByRole("button", { name: "Load BLOCK sample" }).click();
    await expect(page.locator("#r1-verdict")).toHaveText("BLOCK");
    await expect(page.locator("#r1-out-total-risk")).toContainText("44,000");
    await expect(page.locator("#r1-verdict-detail")).toContainText(/at most 9 contract/);
  });

  test("Load covered call sample shows PASS", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await page.getByRole("button", { name: "Load covered call sample" }).click();
    await expect(page.locator("#r1-verdict")).toHaveText("PASS");
    await expect(page.locator("#r1-ticker")).toHaveValue("NVDA");
    await expect(page.locator("#r1-entry")).toHaveValue("175");
  });

  test("sample scenarios table lists computed verdicts", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    const body = page.locator("#r1-sample-scenarios-body");
    await expect(body.locator("tr")).toHaveCount(3);
    await expect(body).toContainText("PASS");
    await expect(body).toContainText("BLOCK");
  });

  test("Clear resets form and hides verdict until valid", async ({ page }) => {
    await signIn(page);
    await freshGate(page);
    await page.getByRole("button", { name: "Clear" }).click();
    await expect(page.locator("#r1-verdict")).toBeHidden();
    await page.locator("#r1-ticker").fill("TSLA");
    await page.locator("#r1-strike").fill("400");
    await page.locator("#r1-credit").fill("8");
    await page.locator("#r1-contracts").fill("1");
    await expect(page.locator("#r1-verdict")).toHaveText("PASS");
  });

  test("approval badge requires PASS and checklist", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await page.getByRole("button", { name: "Load PASS sample" }).click();
    await expect(page.locator("#r1-approved-badge")).toBeHidden();
    await page.locator("#r1-chk-paper").check();
    await page.locator("#r1-chk-two").check();
    await page.locator("#r1-chk-holiday").check();
    await page.locator("#r1-chk-journal").check();
    await expect(page.locator("#r1-approved-badge")).toBeVisible();
  });

  test("copy journal line works with sample loaded", async ({ page, context }) => {
    await context.grantPermissions(["clipboard-read", "clipboard-write"]);
    await signIn(page);
    await page.goto(PATH);
    await page.getByRole("button", { name: "Load PASS sample" }).click();
    await page.getByRole("button", { name: "Copy journal line" }).click();
    const text = await page.evaluate(() => navigator.clipboard.readText());
    expect(text).toContain("TSLA");
    expect(text).toContain("sell_cash_secured_put");
  });
});