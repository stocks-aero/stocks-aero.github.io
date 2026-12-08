import { test, expect } from "@playwright/test";
import { signIn } from "./helpers/auth.js";

const PAPER_PAGES = [
  {
    path: "/MoomooPaper/",
    title: /Moomoo Paper Trading/,
    heading: /wheel strategy status/i,
    pageKey: "MoomooPaper",
    navActive: "Moomoo",
  },
  {
    path: "/TradingViewPaper/",
    title: /TradingView Paper Trading/,
    heading: /alerts, screener and candlestick script/i,
    pageKey: "TradingViewPaper",
    navActive: "TradingView",
  },
  {
    path: "/BeginnerStockLearner/",
    title: /Beginner Stock Learner/,
    heading: /reading candles/i,
    pageKey: "BeginnerStockLearner",
    navActive: null,
  },
];

test.describe("Paper trading & Beginner Stock Learner pages", () => {
  for (const { path } of PAPER_PAGES) {
    test(`redirects unauthenticated visitors from ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      await expect(page).toHaveURL(/\/(index\.html)?$/);
    });
  }

  for (const { path, title, heading, navActive } of PAPER_PAGES) {
    test(`renders when authenticated: ${path}`, async ({ page }) => {
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (msg) => {
        if (msg.type() === "error") errors.push(msg.text());
      });

      await signIn(page);
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);

      const nav = page.getByRole("navigation", { name: "Primary" });
      await expect(nav.getByRole("link", { name: "Dashboard", exact: true })).toBeVisible();
      await expect(nav.getByRole("link", { name: "Moomoo", exact: true })).toBeVisible();
      await expect(nav.getByRole("link", { name: "TradingView", exact: true })).toBeVisible();

      if (navActive) {
        await expect(nav.getByRole("link", { name: navActive, exact: true })).toHaveAttribute(
          "aria-current",
          "page"
        );
      }

      const subnav = page.getByRole("navigation", { name: "Paper trading and learning pages" });
      await expect(subnav.getByRole("link", { name: "Moomoo Paper Trading" })).toBeVisible();
      await expect(subnav.getByRole("link", { name: "TradingView Paper Trading" })).toBeVisible();
      await expect(subnav.getByRole("link", { name: "Beginner Stock Learner" })).toBeVisible();

      expect(errors).toEqual([]);
    });
  }

  for (const { path } of PAPER_PAGES) {
    test(`version badge loads from data/versions.json on ${path}`, async ({ page }) => {
      await signIn(page);
      await page.goto(path);
      const badge = page.locator("#pp-version-badge");
      await expect(badge).toHaveText("Version 1", { timeout: 10000 });
      await expect(page.locator("#pp-version-date")).toContainText(/Updated/i);
      await expect(page.locator("#pp-version-history tr")).toHaveCount(1);
      await expect(page.locator("#pp-version-history")).toContainText("Version 1");
    });
  }

  test("candle journal renders Chart Coach entries on Beginner page", async ({ page }) => {
    await signIn(page);
    await page.goto("/BeginnerStockLearner/");
    const journal = page.locator("#pp-candle-journal");
    await expect(journal.locator(".pp-read-symbol", { hasText: "TSLA" })).toBeVisible();
    await expect(journal.locator(".pp-read-symbol", { hasText: "NVDA" })).toBeVisible();
    await expect(journal).toContainText(/hammer/i);
    await expect(journal.locator(".pp-journal-day")).toHaveCount(1);
    await expect(page.locator("#pp-progress-coach-days")).toHaveText("1");
  });

  for (const { path } of PAPER_PAGES) {
    test(`theme toggle works on ${path}`, async ({ page }) => {
      await signIn(page);
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");

      const toggle = page.locator("#btn-theme-toggle");
      await expect(toggle).toBeVisible();
      await toggle.click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
      await page.locator("#btn-theme-toggle").click();
      await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
    });
  }

  test("Moomoo page loads sim accounts and proposals from JSON", async ({ page }) => {
    await signIn(page);
    await page.goto("/MoomooPaper/");
    await expect(page.locator("#pp-data-as-of")).toContainText(/8 Dec 2026/, { timeout: 10000 });
    await expect(page.locator("#pp-last-refreshed")).toContainText(/Last refreshed:/i);
    await expect(page.locator("#pp-moomoo-accounts")).toContainText("563517");
    await expect(page.locator("#pp-moomoo-accounts")).toContainText("1,000,000");
    await expect(page.locator("#pp-put-proposals")).toContainText("TSLA $330");
    await expect(page.locator("#pp-put-proposals")).toContainText("US.TSLA270115P330000");
    await expect(page.locator("#pp-wheel-journal-mount")).toContainText(/0 logged trades/);
  });

  test("TradingView page loads alerts, screener, and next steps from JSON", async ({ page }) => {
    await signIn(page);
    await page.goto("/TradingViewPaper/");
    await expect(page.locator("#pp-last-refreshed")).toContainText(/Last refreshed:/i);
    await expect(page.locator("#pp-tv-alerts tr")).toHaveCount(6);
    await expect(page.locator("#pp-tv-alerts")).toContainText("NVDA put strike 132");
    await expect(page.locator("#pp-screener-top")).toContainText("SNDK");
    await expect(page.locator("#pp-screener-run-date")).toContainText("5 Dec 2026");
    await expect(page.locator("#pp-next-steps li")).toHaveCount(5);
    await expect(page.locator("#pp-pine-status")).toContainText("Hammer, shooting star");
  });

  test("shows data unavailable when moomoo-paper.json fails to load", async ({ page }) => {
    await signIn(page);
    await page.route("**/data/moomoo-paper.json", (route) => route.abort());
    await page.goto("/MoomooPaper/");
    await expect(page.locator("#pp-data-as-of")).toHaveText("Data unavailable");
    await expect(page.locator("#pp-moomoo-accounts")).toContainText(/Data unavailable/i);
    await expect(page.locator("#pp-put-proposals")).toContainText(/Data unavailable/i);
  });

  test("pill subnav links between the three pages", async ({ page }) => {
    await signIn(page);
    await page.goto("/MoomooPaper/");
    await page
      .getByRole("navigation", { name: "Paper trading and learning pages" })
      .getByRole("link", { name: "TradingView Paper Trading" })
      .click();
    await expect(page).toHaveURL(/TradingViewPaper/);

    await page
      .getByRole("navigation", { name: "Paper trading and learning pages" })
      .getByRole("link", { name: "Beginner Stock Learner" })
      .click();
    await expect(page).toHaveURL(/BeginnerStockLearner/);
  });
});