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

  function getConfiguredUsers(cfg) {
    if (!cfg) return [];
    if (Array.isArray(cfg.users) && cfg.users.length > 0) {
      return cfg.users;
    }
    if (cfg.usernameSha256 && cfg.passwordSha256) {
      return [
        {
          usernameSha256: cfg.usernameSha256,
          passwordSha256: cfg.passwordSha256,
        },
      ];
    }
    return [];
  }

  async function verifyCredentials(username, password) {
    const users = getConfiguredUsers(global.STOCKS_AERO_AUTH);
    if (!users.length) return false;
    const [userHash, passHash] = await Promise.all([
      sha256Hex(username),
      sha256Hex(password),
    ]);
    return users.some(
      (entry) =>
        userHash === entry.usernameSha256 && passHash === entry.passwordSha256
    );
  }

  function setSession(rememberMe, username) {
    const payload = JSON.stringify({
      status: AUTH_OK,
      at: Date.now(),
      remember: !!rememberMe,
      ...(username ? { username: String(username) } : {}),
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

  function getSessionUsername() {
    const raw =
      global.sessionStorage.getItem(SESSION_KEY) ||
      global.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    try {
      const data = JSON.parse(raw);
      if (data.status !== AUTH_OK) return null;
      return typeof data.username === "string" ? data.username : null;
    } catch {
      return null;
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
    getConfiguredUsers,
    verifyCredentials,
    setSession,
    clearSession,
    isAuthenticated,
    getSessionUsername,
    requireAuth,
  };
})(window);