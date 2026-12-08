/**
 * Early redirect for protected pages — load synchronously in <head> with data-login.
 * Uses the same session key and status as js/auth.js (no credential hashes here).
 */
(function (global) {
  var script = document.currentScript;
  var login = (script && script.getAttribute("data-login")) || "index.html";
  var SESSION_KEY = "stocksAeroAuth";
  var AUTH_OK = "authenticated";
  var RETURN_PARAM = "return";

  function sanitizeReturnPath(path) {
    if (path == null || typeof path !== "string") return null;
    var p = path.trim();
    if (!p) return null;
    try {
      p = decodeURIComponent(p);
    } catch (e) {
      return null;
    }
    if (p.charAt(0) !== "/") return null;
    if (p.indexOf("//") === 0) return null;
    if (p.indexOf("://") !== -1) return null;
    if (p.indexOf("\\") !== -1) return null;
    if (/[\x00-\x1f\x7f]/.test(p)) return null;
    return p;
  }

  function loginLandingUrl(loginHref, loc) {
    var resolved;
    try {
      resolved = new URL(loginHref, loc.href);
    } catch (e) {
      resolved = new URL("/index.html", loc.origin);
    }
    if (/\/index\.html$/i.test(resolved.pathname)) {
      return new URL("/", resolved.origin);
    }
    return resolved;
  }

  function buildLoginRedirect(loginHref) {
    var loc = global.location;
    var safe = sanitizeReturnPath(loc.pathname + loc.search + loc.hash);
    var target = loginLandingUrl(loginHref, loc);
    if (safe) {
      target.searchParams.set(RETURN_PARAM, safe);
    }
    return target.pathname + target.search + target.hash;
  }

  var raw =
    global.sessionStorage.getItem(SESSION_KEY) ||
    global.localStorage.getItem(SESSION_KEY);
  var ok = false;
  if (raw) {
    try {
      ok = JSON.parse(raw).status === AUTH_OK;
    } catch (e) {
      ok = false;
    }
  }
  if (!ok) {
    global.location.replace(buildLoginRedirect(login));
  }
})(window);