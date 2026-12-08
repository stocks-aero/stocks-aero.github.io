import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const GATED_PATHS = [
  { path: "/Algo/", title: /Moomoo Algo/ },
  { path: "/MCP_details/", heading: /MCP capabilities reference/i },
  { path: "/MoomooMCP/", title: /Moomoo MCP/ },
  { path: "/TradingViewMCP/", title: /TradingView MCP/ },
  { path: "/GrokBots/", heading: /315 trading Grok Bots/i },
  {
    path: "/GrokBots/bots/warren-buffett/",
    heading: /Warren Buffett/i,
  },
];

test.describe("Protected MCP & Grok sections", () => {
  for (const { path, heading, title } of GATED_PATHS) {
    test(`redirects unauthenticated visitors from ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const u = new URL(page.url());
      expect(u.searchParams.get("return")).toBe(path);
      expect(u.pathname.replace(/\/$/, "") === "" || /index\.html$/.test(u.pathname)).toBeTruthy();
    });
  }

  test("single sign-in unlocks dashboard and all gated sections", async ({ page }) => {
    await signIn(page);

    await page.goto("/Algo/");
    await expect(page).toHaveTitle(/Moomoo Algo/);

    await page.goto("/MCP_details/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /MCP capabilities reference/i
    );

    await page.goto("/MoomooMCP/");
    await expect(page).toHaveTitle(/Moomoo MCP/);

    await page.goto("/TradingViewMCP/");
    await expect(page).toHaveTitle(/TradingView MCP/);

    await page.goto("/GrokBots/");
    await expect(
      page.getByRole("heading", { name: /315 trading Grok Bots/i })
    ).toBeVisible();

    await page.goto("/GrokBots/bots/warren-buffett/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /Warren Buffett/i
    );

    await page.goto("/dashboard.html");
    await expect(page.locator("#watchlist-body tr")).toHaveCount(10);
  });
});