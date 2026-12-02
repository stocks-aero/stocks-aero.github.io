import { expect } from "@playwright/test";

export const USER = "admin";
export const PASS = "StocksAero2026!";

export async function signIn(page) {
  await page.goto("/index.html");
  const onLogin = await page
    .locator("#username")
    .isVisible({ timeout: 3000 })
    .catch(() => false);

  if (onLogin) {
    await page.locator("#username").fill(USER);
    await page.locator("#password").fill(PASS);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard(\.html)?$/);
    return;
  }

  await expect(page).toHaveURL(/dashboard(\.html)?$/);
}