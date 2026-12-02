import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

test.describe("Combined MCP details reference", () => {
  test("loads 145 tools, filters, and expands parameters", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await signIn(page);
    await page.goto("/MCP_details/");
    await expect(page).toHaveTitle(/MCP Capabilities Reference/);
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(145);

    await page
      .getByRole("tab", { name: "Moomoo MCP (107)" })
      .click();
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(107);

    await page
      .getByRole("tab", { name: "TradingView MCP (38)" })
      .click();
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(38);

    await page.getByRole("tab", { name: "All (145)" }).click();

    await page.locator("#mcp-search").fill("mcp-tv-create-alert");
    await expect(page.locator("#mcp-tools-grid .mcp-card")).toHaveCount(1);

    await page.locator("#mcp-search").fill("");
    await page.locator('.mcp-access-filter button[data-access="write"]').click();
    const writeCount = await page.locator("#mcp-tools-grid .mcp-card").count();
    expect(writeCount).toBeGreaterThan(0);
    expect(writeCount).toBeLessThan(145);

    await page.locator('.mcp-access-filter button[data-access="all"]').click();
    const firstCard = page.locator("#mcp-tools-grid .mcp-card").first();
    await firstCard
      .locator("details.mcp-details:not(.mcp-details-desc) summary")
      .click();
    await expect(
      firstCard.locator("details.mcp-details:not(.mcp-details-desc) .mcp-param-table, details.mcp-details:not(.mcp-details-desc) .mcp-muted")
    ).toBeVisible();

    await expect(
      page
        .getByRole("navigation", { name: "Primary" })
        .getByRole("link", { name: "Moomoo", exact: true })
    ).toHaveAttribute("href", /MoomooMCP/);

    expect(errors).toEqual([]);
  });
});