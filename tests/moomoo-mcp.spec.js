import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

test.describe("Moomoo MCP reference page", () => {
  test("loads all 107 tools, filter and search", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await signIn(page);
    await page.goto("/MoomooMCP/");
    await expect(page).toHaveTitle(/Moomoo MCP/);
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(107);
    await expect(page.locator(".mcp-tool-id").first()).toContainText("account_");

    await page.getByRole("tab", { name: "Live Trading" }).click();
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(5);

    await page.getByRole("tab", { name: "All" }).click();
    await page.locator("#mcp-search").fill("quote_history_kline");
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(1);
    await expect(page.locator(".mcp-tool-id")).toContainText("quote_history_kline");

    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: "Dashboard", exact: true })).toHaveAttribute(
      "href",
      /dashboard\.html/
    );
    await expect(nav.getByRole("link", { name: "TradingView", exact: true })).toHaveAttribute(
      "href",
      /TradingViewMCP/
    );

    expect(errors).toEqual([]);
  });

  test("cross-link from dashboard", async ({ page }) => {
    await page.goto("/index.html");
    await page.locator("#username").fill("admin");
    await page.locator("#password").fill("StocksAero2026!");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/dashboard/);
    await page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Moomoo", exact: true }).click();
    await expect(page).toHaveURL(/MoomooMCP/);
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(107);
  });
});