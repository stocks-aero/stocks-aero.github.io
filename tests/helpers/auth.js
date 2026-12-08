import { expect } from "@playwright/test";

export const AUTH_SESSION_KEY = "stocksAeroAuth";

/** SHA-256 of `testuser` / `test-fixture-only` (test fixture only). */
const FIXTURE_USER_HASH =
  "ae5deb822e0d71992900471a7199d0d95b8e7c9d05c40a8245a281fd2c1d6684";
const FIXTURE_PASS_HASH =
  "144683cbcb0161d1a3ce57eaed505ea35c4e56a163694fbd5d7507d484d45688";
/** SHA-256 of `fixture-alt-user` / `fixture-alt-pass` (test fixture only). */
const FIXTURE_ALT_USER_HASH =
  "eb82e12665b26c1b46eb30d828087c9b9361202173087a0016923a2636ea0537";
const FIXTURE_ALT_PASS_HASH =
  "7096ee79a5347e6b4713f6e37743ac93504a3b1f002588d9ee78f95750212205";

/** Test-only multi-user config (see tests/dashboard.spec.js and tests/auth-multi-user.spec.js). */
const FIXTURE_AUTH_JS = `window.STOCKS_AERO_AUTH = {
  usernameSha256: "${FIXTURE_USER_HASH}",
  passwordSha256: "${FIXTURE_PASS_HASH}",
  users: [
    {
      usernameSha256: "${FIXTURE_USER_HASH}",
      passwordSha256: "${FIXTURE_PASS_HASH}",
    },
    {
      usernameSha256: "${FIXTURE_ALT_USER_HASH}",
      passwordSha256: "${FIXTURE_ALT_PASS_HASH}",
    },
  ],
};`;

export const FIXTURE_ALT_USER = "fixture-alt-user";
export const FIXTURE_ALT_PASS = "fixture-alt-pass";

/** MaCN username digest in production auth-config.js */
export const MACN_USERNAME_SHA256 =
  "a68ba8ac83a54b213faf09cc51ec509a76eaf569289ab244d52aab9f91127281";

export async function seedAuthenticatedSession(
  page,
  { remember = false, username = null } = {}
) {
  await page.addInitScript(
    ({ key, remember, username }) => {
      const payload = JSON.stringify({
        status: "authenticated",
        at: Date.now(),
        remember: !!remember,
        ...(username ? { username: String(username) } : {}),
      });
      if (remember) {
        localStorage.setItem(key, payload);
      } else {
        sessionStorage.setItem(key, payload);
      }
    },
    { key: AUTH_SESSION_KEY, remember, username }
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