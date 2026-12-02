import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

test.describe("Algo strategy page", () => {
  test("auth guard redirects logged-out users", async ({ page }) => {
    await page.goto("/Algo/", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/(index\.html)?$/);
  });

  test("loads flow, MCP sections, and nav", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await signIn(page);
    await page.goto("/Algo/");
    await expect(page).toHaveTitle(/Moomoo Algo/);
    await expect(page.getByRole("heading", { name: /MACD 10-minute crossover/i })).toBeVisible();

    await expect(page.locator("#algo-flow-svg .algo-flow-node")).toHaveCount(8);
    await expect(page.locator(".algo-mode-pill")).toHaveText("Live Trade");

    await page.locator('[data-node="death"]').click();
    await expect(page.locator("#algo-node-title")).toContainText("Deadth Cross");

    await expect(page.getByRole("heading", { name: /How to build this with MCP/i })).toBeVisible();
    await expect(page.getByText(/None of the 107 Moomoo MCP tools create/)).toBeVisible();
    await expect(page.getByRole("heading", { name: /Approach A — TradingView Pine/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Approach B — Moomoo MCP agent loop/i })).toBeVisible();
    await expect(page.getByText(/wait for your explicit confirmation/i)).toBeVisible();
    await expect(page.locator("#pine-sample")).toContainText("@version=6");

    const nav = page.getByRole("navigation", { name: "Primary" });
    await expect(nav.getByRole("link", { name: "Moomoo", exact: true })).toHaveAttribute(
      "href",
      /MoomooMCP/
    );
    await expect(nav.getByRole("link", { name: "MCP Reference", exact: true })).toHaveAttribute(
      "href",
      /MCP_details/
    );
    await expect(nav.getByRole("link", { name: "Algo", exact: true })).toHaveAttribute(
      "aria-current",
      "page"
    );

    expect(errors).toEqual([]);
  });
});