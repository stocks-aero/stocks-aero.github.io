import { readdirSync, readFileSync, statSync } from "fs";
import { join, relative } from "path";
import { test, expect } from "./fixtures.js";
import { signIn } from "./helpers/auth.js";

const ROOT = process.cwd();
const GOATCOUNTER_ATTR = 'data-goatcounter="https://stocksaero.goatcounter.com/count"';
const GOATCOUNTER_SNIPPET =
  '<script data-goatcounter="https://stocksaero.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>';
const VISITOR_COUNTER_MARKER = "visitor-counter.js";

function walkHtml(dir, acc = []) {
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name === ".git") continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walkHtml(p, acc);
    else if (name.endsWith(".html")) acc.push(p);
  }
  return acc;
}

test.describe("GoatCounter embed", () => {
  test("every HTML file contains the GoatCounter script tag", () => {
    const missing = [];
    for (const file of walkHtml(ROOT)) {
      const html = readFileSync(file, "utf8");
      if (!html.includes(GOATCOUNTER_SNIPPET)) {
        missing.push(relative(ROOT, file));
      }
    }
    expect(missing).toEqual([]);
  });

  test("every HTML file loads visitor-counter.js", () => {
    const missing = [];
    for (const file of walkHtml(ROOT)) {
      const html = readFileSync(file, "utf8");
      if (!html.includes(VISITOR_COUNTER_MARKER)) {
        missing.push(relative(ROOT, file));
      }
    }
    expect(missing).toEqual([]);
  });

  test("authenticated dashboard page loads the embed (gc.zgo.at blocked in tests)", async ({
    page,
  }) => {
    let goatRequest = false;
    page.on("request", (req) => {
      if (/gc\.zgo\.at/.test(req.url())) goatRequest = true;
    });
    await signIn(page);
    await page.goto("/dashboard.html");
    await expect(page.locator(`script[${GOATCOUNTER_ATTR}]`)).toHaveCount(1);
    await page.waitForTimeout(300);
    expect(goatRequest).toBe(true);
  });
});

test.describe("Visitors page auth", () => {
  test("redirects unauthenticated visitors from /Visitors/", async ({ page }) => {
    await page.goto("/Visitors/", { waitUntil: "domcontentloaded" });
    const u = new URL(page.url());
    expect(u.searchParams.get("return")).toBe("/Visitors/");
    expect(u.pathname.replace(/\/$/, "") === "" || /index\.html$/.test(u.pathname)).toBeTruthy();
  });

  test("renders tracked paths when authenticated", async ({ page }) => {
    await page.route("**/stocksaero.goatcounter.com/counter/**", async (route) => {
      const enc = route.request().url().split("/counter/")[1].replace(/\.json$/, "");
      const path = decodeURIComponent(enc);
      const count = path === "TOTAL" ? "99" : "3";
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({ count, count_unique: count }),
      });
    });
    await signIn(page);
    await page.goto("/Visitors/");
    await expect(page).toHaveTitle(/Visitors/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/privacy-friendly/i);
    await expect(
      page.getByRole("link", { name: "Open full visitor dashboard", exact: true })
    ).toHaveAttribute("href", "https://stocksaero.goatcounter.com");
    const rows = page.locator("#visitors-paths-body tr");
    await expect(rows).not.toHaveCount(0);
    await expect(page.locator("#visitors-paths-body")).toContainText("/MoomooPaper/");
    await expect(page.locator("#visitors-paths-body")).toContainText("/Visitors/");
    await expect(page.locator("#visitors-paths-body")).toContainText("/PT-TV-Aero_rule1/");
    await expect(page.locator("#visitors-site-total")).toHaveText("99");
    await expect(page.locator(".vis-count-cell").first()).toBeVisible();
  });
});