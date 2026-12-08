import { test, expect } from "./fixtures.js";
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
  {
    path: "/PT-TV-Aero/",
    title: /PT-TV-Aero/,
    heading: /TradingView paper training/i,
    pageKey: "PT-TVAero",
    navActive: "TradingView",
  },
  {
    path: "/Visitors/",
    title: /Visitors/,
    heading: /privacy-friendly/i,
    pageKey: null,
    navActive: null,
  },
];

test.describe("Paper trading & Beginner Stock Learner pages", () => {
  for (const { path } of PAPER_PAGES) {
    test(`redirects unauthenticated visitors from ${path}`, async ({ page }) => {
      await page.goto(path, { waitUntil: "domcontentloaded" });
      const u = new URL(page.url());
      expect(u.searchParams.get("return")).toBe(path);
      expect(u.pathname.replace(/\/$/, "") === "" || /index\.html$/.test(u.pathname)).toBeTruthy();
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
      await expect(subnav.getByRole("link", { name: "PT-TV-Aero" })).toBeVisible();
      await expect(subnav.getByRole("link", { name: "2% Risk Gate" })).toBeVisible();
      await expect(subnav.getByRole("link", { name: "Theta Tracker" })).toBeVisible();
      await expect(subnav.getByRole("link", { name: "Trade Journal" })).toBeVisible();
      await expect(subnav.getByRole("link", { name: "Visitors", exact: true })).toBeVisible();

      expect(errors).toEqual([]);
    });
  }

  const VERSION_PAGES = PAPER_PAGES.filter((p) => p.pageKey);

  for (const { path } of VERSION_PAGES) {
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

  test("pill subnav links between paper pages, PT-TV-Aero, and Visitors", async ({ page }) => {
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

    await page
      .getByRole("navigation", { name: "Paper trading and learning pages" })
      .getByRole("link", { name: "PT-TV-Aero" })
      .click();
    await expect(page).toHaveURL(/PT-TV-Aero/);

    await page
      .getByRole("navigation", { name: "Paper trading and learning pages" })
      .getByRole("link", { name: "Visitors", exact: true })
      .click();
    await expect(page).toHaveURL(/Visitors/);
  });

  test("dashboard paper hub links to PT-TV-Aero", async ({ page }) => {
    await signIn(page);
    await page.goto("/dashboard.html");
    await page
      .getByRole("navigation", { name: "Paper trading and learning pages" })
      .getByRole("link", { name: "PT-TV-Aero" })
      .click();
    await expect(page).toHaveURL(/PT-TV-Aero/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/paper training/i);
  });
});