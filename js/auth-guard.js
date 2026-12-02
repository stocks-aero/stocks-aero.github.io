/**
 * Early redirect for protected pages — load synchronously in <head> with data-login.
 * Uses the same session key and status as js/auth.js (no credential hashes here).
 */
(function (global) {
  var script = document.currentScript;
  var login = (script && script.getAttribute("data-login")) || "index.html";
  var SESSION_KEY = "stocksAeroAuth";
  var AUTH_OK = "authenticated";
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
    global.location.replace(login);
  }
})(window);