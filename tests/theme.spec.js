import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const THEME_KEY = "stocksAeroTheme";

test.describe("Theme toggle", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/index.html");
    await page.evaluate((key) => localStorage.removeItem(key), THEME_KEY);
  });

  test("login page toggle switches theme and persists", async ({ page }) => {
    await expect(page.locator("html")).not.toHaveAttribute("data-theme", "light");
    const toggle = page.getByRole("button", { name: "Switch to light theme" });
    await expect(toggle).toBeVisible();

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

    const bgLight = await page.evaluate(() =>
      getComputedStyle(document.body).backgroundColor
    );
    expect(bgLight).not.toBe("rgb(11, 14, 17)");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.getByRole("button", { name: "Switch to dark theme" })).toBeVisible();

    await page.getByRole("button", { name: "Switch to dark theme" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    const bgDark = await page.evaluate(() =>
      getComputedStyle(document.body).backgroundColor
    );
    expect(bgDark).toBe("rgb(11, 14, 17)");
  });

  test("nav theme toggle on dashboard", async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard.html");
    await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

    const toggle = page.locator("#btn-theme-toggle");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-label", "Switch to light theme");

    await toggle.click();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    const bgLight = await page.evaluate(() =>
      getComputedStyle(document.body).backgroundColor
    );
    expect(bgLight).not.toBe("rgb(11, 14, 17)");

    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
    await expect(page.locator("#btn-theme-toggle")).toHaveAttribute(
      "aria-label",
      "Switch to dark theme"
    );
  });
});