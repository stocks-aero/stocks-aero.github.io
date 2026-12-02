import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const SECTIONS = [
  { path: "/dashboard.html", active: "Dashboard", clocks: true, subtoolbar: true },
  { path: "/tesla.html", active: "Tesla", clocks: true },
  { path: "/Algo/", active: "Algo", clocks: true },
  { path: "/TradingViewMCP/", active: "TradingView", clocks: true },
  { path: "/MoomooMCP/", active: "Moomoo", clocks: true },
  { path: "/MCP_details/", active: "MCP Reference", clocks: true },
  { path: "/GrokBots/", active: "Grok Bots", clocks: true },
  { path: "/GrokBots/bots/warren-buffett/", active: "Grok Bots", clocks: true },
];

test.describe("Standardized site navigation", () => {
  test.beforeEach(async ({ page }) => {
    await signIn(page);
  });

  for (const { path, active, clocks, subtoolbar } of SECTIONS) {
    test(`menu, clocks, and active state on ${path}`, async ({ page }) => {
      await page.goto(path);
      const nav = page.getByRole("navigation", { name: "Primary" });
      await expect(nav).toBeVisible();
      await expect(nav.getByRole("link", { name: active, exact: true })).toHaveAttribute(
        "aria-current",
        "page"
      );
      await expect(nav.locator(".nav-icon").first()).toBeVisible();
      for (const label of [
        "Dashboard",
        "Tesla",
        "Algo",
        "TradingView",
        "Moomoo",
        "MCP Reference",
        "Grok Bots",
      ]) {
        await expect(nav.getByRole("link", { name: label, exact: true })).toBeVisible();
      }

      if (clocks) {
        await expect(page.locator("#clock-ny")).not.toHaveText("--:--:--");
        await expect(page.locator("#clock-mel")).not.toHaveText("--:--:--");
        await expect(page.locator("#clock-sg")).not.toHaveText("--:--:--");
        await expect(page.locator("#market-pill")).toBeVisible();
      }

      await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();

      if (subtoolbar) {
        await expect(page.locator("#dash-subtoolbar")).toBeVisible();
        await expect(page.getByRole("button", { name: "API Settings" })).toBeVisible();
        await expect(page.getByPlaceholder("Ticker")).toBeVisible();
      } else {
        await expect(page.locator("#dash-subtoolbar")).toHaveCount(0);
      }
    });
  }
});