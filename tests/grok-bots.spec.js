import { test, expect } from "@playwright/test";
import { readFileSync } from "fs";
import { join } from "path";
import { signIn } from "./helpers/auth.js";

const manifest = JSON.parse(
  readFileSync(join(process.cwd(), "GrokBots/stock-guide-manifest.json"), "utf8")
);

test.describe("Grok Bots directory & guides", () => {
  test("directory loads, guide filter, sample subpage", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });

    await signIn(page);
    await page.goto("/GrokBots/");
    await expect(page.getByRole("heading", { name: /315 trading Grok Bots/i })).toBeVisible();
    await expect(page.locator("#grok-bot-list .grok-card")).not.toHaveCount(0);

    await page
      .getByRole("button", { name: /Stock guides only/i })
      .click();
    const guideCards = page.locator("#grok-bot-list .has-guide");
    await expect(guideCards.first()).toBeVisible();
    await expect(guideCards).toHaveCount(manifest.guideCount);

    const firstGuideLink = guideCards.first().locator("a.grok-title-link");
    await expect(firstGuideLink).toBeVisible();
    const href = await firstGuideLink.getAttribute("href");
    expect(href).toMatch(/^bots\/[^/]+\/$/);

    await firstGuideLink.click();
    await expect(page).toHaveURL(/\/GrokBots\/bots\/[^/]+\//);
    await expect(page.getByRole("link", { name: /Grok Bots directory/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Add to Grok Bot/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /View desk on hft\.md/i })).toBeVisible();

    expect(errors, `console errors: ${errors.join("; ")}`).toEqual([]);
  });

  test("manifest slugs match on-disk guide pages", async ({ request }) => {
    const slugs = Object.values(manifest.byBotId).map((e) => e.slug);
    expect(slugs.length).toBe(manifest.guideCount);
    expect(new Set(slugs).size).toBe(slugs.length);

    const sample = slugs.slice(0, 5);
    for (const slug of sample) {
      const res = await request.get(`/GrokBots/bots/${slug}/`);
      expect(res.ok(), `missing guide ${slug}`).toBeTruthy();
    }
  });
});