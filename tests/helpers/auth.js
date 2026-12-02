import { expect } from "@playwright/test";

export const USER = "admin";
export const PASS = "StocksAero2026!";

export async function signIn(page) {
  await page.goto("/index.html");
  await page.locator("#username").fill(USER);
  await page.locator("#password").fill(PASS);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/dashboard(\.html)?$/);
}