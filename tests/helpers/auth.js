import { expect } from "@playwright/test";

export const AUTH_SESSION_KEY = "stocksAeroAuth";

/** Test-only credential hashes (see tests/dashboard.spec.js login tests). */
const FIXTURE_AUTH_JS = `window.STOCKS_AERO_AUTH = {
  usernameSha256: "ae5deb822e0d71992900471a7199d0d95b8e7c9d05c40a8245a281fd2c1d6684",
  passwordSha256: "144683cbcb0161d1a3ce57eaed505ea35c4e56a163694fbd5d7507d484d45688",
};`;

export async function seedAuthenticatedSession(page, { remember = false } = {}) {
  await page.addInitScript(
    ({ key, remember }) => {
      const payload = JSON.stringify({
        status: "authenticated",
        at: Date.now(),
        remember: !!remember,
      });
      if (remember) {
        localStorage.setItem(key, payload);
      } else {
        sessionStorage.setItem(key, payload);
      }
    },
    { key: AUTH_SESSION_KEY, remember }
  );
}

export async function installLoginFixtureAuth(page) {
  await page.route("**/js/auth-config.js", async (route) => {
    await route.fulfill({
      status: 200,
      contentType: "application/javascript",
      body: FIXTURE_AUTH_JS,
    });
  });
}

/** Open a protected page with a pre-seeded session (no login form). */
export async function signIn(page) {
  await seedAuthenticatedSession(page);
  await page.goto("/dashboard.html");
  await expect(page).toHaveURL(/dashboard(\.html)?$/);
}