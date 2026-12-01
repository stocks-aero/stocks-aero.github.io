/**
 * Shared authentication helpers (Web Crypto SHA-256 + session storage)
 */
(function (global) {
  const SESSION_KEY = "stocksAeroAuth";
  const AUTH_OK = "authenticated";

  async function sha256Hex(text) {
    const buf = await global.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(text)
    );
    return [...new Uint8Array(buf)]
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }

  async function verifyCredentials(username, password) {
    const cfg = global.STOCKS_AERO_AUTH;
    if (!cfg) return false;
    const [userHash, passHash] = await Promise.all([
      sha256Hex(username),
      sha256Hex(password),
    ]);
    return userHash === cfg.usernameSha256 && passHash === cfg.passwordSha256;
  }

  function setSession(rememberMe) {
    const payload = JSON.stringify({
      status: AUTH_OK,
      at: Date.now(),
      remember: !!rememberMe,
    });
    if (rememberMe) {
      global.localStorage.setItem(SESSION_KEY, payload);
      global.sessionStorage.removeItem(SESSION_KEY);
    } else {
      global.sessionStorage.setItem(SESSION_KEY, payload);
      global.localStorage.removeItem(SESSION_KEY);
    }
  }

  function clearSession() {
    global.localStorage.removeItem(SESSION_KEY);
    global.sessionStorage.removeItem(SESSION_KEY);
  }

  function isAuthenticated() {
    const raw =
      global.sessionStorage.getItem(SESSION_KEY) ||
      global.localStorage.getItem(SESSION_KEY);
    if (!raw) return false;
    try {
      const data = JSON.parse(raw);
      return data.status === AUTH_OK;
    } catch {
      return false;
    }
  }

  function requireAuth(redirectTo) {
    if (!isAuthenticated()) {
      global.location.replace(redirectTo || "index.html");
      return false;
    }
    return true;
  }

  global.StocksAeroAuth = {
    sha256Hex,
    verifyCredentials,
    setSession,
    clearSession,
    isAuthenticated,
    requireAuth,
  };
})(window);