import { test, expect } from "./fixtures.js";
import { signIn } from "./helpers/auth.js";

const COUNTER_HOST = "**/stocksaero.goatcounter.com/counter/**";

function jsonCounter(count) {
  return { contentType: "application/json", body: JSON.stringify({ count: String(count), count_unique: String(count) }) };
}

test.describe("Visitor counter badge", () => {
  test("shows unique visitor count from API", async ({ page }) => {
    await page.route(COUNTER_HOST, async (route) => {
      const path = decodeURIComponent(route.request().url().split("/counter/")[1].replace(/\.json$/, ""));
      if (path === "TOTAL") {
        await route.fulfill(jsonCounter(100));
        return;
      }
      await route.fulfill(jsonCounter(42));
    });
    await signIn(page);
    await page.goto("/dashboard.html");
    const badge = page.locator(".sa-visitor-badge");
    await expect(badge).toBeVisible({ timeout: 10000 });
    await expect(badge).toContainText("42");
    await expect(badge).toContainText("unique visitors");
  });

  test("404 from API shows new page with zero", async ({ page }) => {
    await page.route(COUNTER_HOST, async (route) => {
      await route.fulfill({ status: 404, body: "not found" });
    });
    await page.goto("/index.html");
    const badge = page.locator(".sa-visitor-badge");
    await expect(badge).toBeVisible({ timeout: 10000 });
    await expect(badge).toContainText("0");
    await expect(badge).toContainText("new page");
  });

  test("API error does not break the page", async ({ page }) => {
    await page.route(COUNTER_HOST, async (route) => {
      await route.fulfill({ status: 500, body: "error" });
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await signIn(page);
    await page.goto("/dashboard.html");
    await expect(page.getByRole("heading", { level: 2, name: /Session Timeline/i })).toBeVisible({
      timeout: 10000,
    });
    await expect(page.locator(".sa-visitor-badge")).toContainText("—");
    expect(errors).toEqual([]);
  });

  test("403 shows em dash and settings note on Visitors table", async ({ page }) => {
    await page.route(COUNTER_HOST, async (route) => {
      await route.fulfill({ status: 403, body: "forbidden" });
    });
    await signIn(page);
    await page.goto("/Visitors/");
    await expect(page.locator("#visitors-settings-note")).toBeVisible({ timeout: 15000 });
    await expect(page.locator("#visitors-paths-body tr").first()).toBeVisible();
    await expect(page.locator(".vis-count-cell").first()).toHaveText("—");
  });
});

test.describe("Visitors page counts table", () => {
  test("renders paths with mocked unique counts and site total", async ({ page }) => {
    await page.route(COUNTER_HOST, async (route) => {
      const enc = route.request().url().split("/counter/")[1].replace(/\.json$/, "");
      const path = decodeURIComponent(enc);
      if (path === "TOTAL") {
        await route.fulfill(jsonCounter(500));
        return;
      }
      if (path === "/MoomooPaper/") {
        await route.fulfill(jsonCounter(12));
        return;
      }
      if (path === "/") {
        await route.fulfill({ status: 404, body: "" });
        return;
      }
      await route.fulfill(jsonCounter(1));
    });
    await signIn(page);
    await page.goto("/Visitors/");
    await expect(page.locator("#visitors-site-total")).toHaveText("500", { timeout: 15000 });
    const body = page.locator("#visitors-paths-body");
    await expect(body).toContainText("/MoomooPaper/");
    await expect(body.getByRole("row", { name: /\/MoomooPaper\/.*12/ })).toBeVisible();
    await page.getByRole("button", { name: "Unique visitors" }).click();
    await expect(body.locator("tr").first().locator(".vis-count-cell")).not.toHaveText("—");
  });
});