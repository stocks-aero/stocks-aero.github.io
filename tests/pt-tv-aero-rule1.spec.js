import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const PATH = "/PT-TV-Aero_rule1/";

async function fillBasePass(page) {
  await page.locator("#r1-account").fill("1000000");
  await page.locator("#r1-ticker").fill("TSLA");
  await page.locator("#r1-strike").fill("100");
  await page.locator("#r1-credit").fill("2");
  await page.locator("#r1-contracts").fill("1");
  await page.locator("#r1-auto-stop").check();
}

test.describe("PT-TV-Aero 2% risk gate", () => {
  test("redirects unauthenticated visitors with return param", async ({ page }) => {
    await page.goto(PATH, { waitUntil: "domcontentloaded" });
    const u = new URL(page.url());
    expect(u.searchParams.get("return")).toBe("/PT-TV-Aero_rule1/");
  });

  test("shows PASS within 2% budget", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await fillBasePass(page);
    await expect(page.locator("#r1-verdict")).toBeVisible();
    await expect(page.locator("#r1-verdict")).toHaveText("PASS");
    await expect(page.locator("#r1-verdict")).toHaveClass(/r1-verdict-pass/);
    await expect(page.locator("#r1-out-total-risk")).toContainText("1,300");
    await expect(page.locator("#r1-errors")).toBeHidden();
  });

  test("shows BLOCK when risk exceeds 2% budget", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await fillBasePass(page);
    await page.locator("#r1-contracts").fill("20");
    await expect(page.locator("#r1-verdict")).toHaveText("BLOCK");
    await expect(page.locator("#r1-verdict")).toHaveClass(/r1-verdict-block/);
    await expect(page.locator("#r1-verdict-detail")).toContainText(/at most 15 contract/);
  });

  test("computes max contracts at 2%", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await fillBasePass(page);
    await expect(page.locator("#r1-out-max-contracts")).toHaveText("15");
    await expect(page.locator("#r1-out-budget")).toContainText("20,000");
  });

  test("hides verdict until inputs are valid", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await expect(page.locator("#r1-verdict")).toBeHidden();
    await page.locator("#r1-strike").fill("100");
    await expect(page.locator("#r1-verdict")).toBeHidden();
    await fillBasePass(page);
    await expect(page.locator("#r1-verdict")).toBeVisible();
  });

  test("approval badge requires PASS and checklist", async ({ page }) => {
    await signIn(page);
    await page.goto(PATH);
    await fillBasePass(page);
    await expect(page.locator("#r1-approved-badge")).toBeHidden();
    await page.locator("#r1-chk-paper").check();
    await page.locator("#r1-chk-two").check();
    await page.locator("#r1-chk-holiday").check();
    await page.locator("#r1-chk-journal").check();
    await expect(page.locator("#r1-approved-badge")).toBeVisible();
  });
});