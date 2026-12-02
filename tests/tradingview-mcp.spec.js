import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

test.describe("TradingView MCP reference page", () => {
  test("loads all 38 tools, filter and search", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await signIn(page);
    await signIn(page);
    await page.goto("/TradingViewMCP/");
    await expect(page).toHaveTitle(/TradingView MCP/);
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(38);
    await expect(page.locator(".mcp-tool-id").first()).toContainText("mcp-");

    await page.getByRole("tab", { name: "Watchlists" }).click();
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(8);

    await page.getByRole("tab", { name: "All" }).click();
    await page.locator("#mcp-search").fill("ohlcv");
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(1);
    await expect(page.locator(".mcp-tool-id")).toContainText("mcp-tv-get-ohlcv");

    await expect(
      page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Dashboard", exact: true })
    ).toHaveAttribute("href", /dashboard\.html/);

    expect(errors).toEqual([]);
  });
});