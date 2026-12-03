/**
 * Site theme (dark default, light optional) — apply early via <head> sync script.
 */
(function (global) {
  const STORAGE_KEY = "stocksAeroTheme";
  const DEFAULT_THEME = "dark";

  const THEME_ICON =
    '<svg class="nav-icon theme-icon" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.75"/><path d="M12 3a9 9 0 0 1 0 18V3z" fill="currentColor"/></svg>';

  function readStored() {
    try {
      const v = global.localStorage.getItem(STORAGE_KEY);
      return v === "light" ? "light" : DEFAULT_THEME;
    } catch {
      return DEFAULT_THEME;
    }
  }

  function normalize(theme) {
    return theme === "light" ? "light" : DEFAULT_THEME;
  }

  function apply(theme) {
    const t = normalize(theme);
  const root = document.documentElement;
    root.setAttribute("data-theme", t);
    root.style.colorScheme = t;
    return t;
  }

  apply(readStored());

  function currentTheme() {
    return document.documentElement.getAttribute("data-theme") === "light"
      ? "light"
      : DEFAULT_THEME;
  }

  function toggleLabel(theme) {
    return theme === "light" ? "Switch to dark theme" : "Switch to light theme";
  }

  function syncToggleButtons() {
    const theme = currentTheme();
    const label = toggleLabel(theme);
    document.querySelectorAll("[data-theme-toggle]").forEach((btn) => {
      btn.setAttribute("aria-label", label);
      btn.setAttribute("title", label);
      btn.setAttribute("aria-pressed", theme === "light" ? "true" : "false");
    });
  }

  function setTheme(theme) {
    const t = normalize(theme);
    apply(t);
    try {
      global.localStorage.setItem(STORAGE_KEY, t);
    } catch {
      /* ignore */
    }
    syncToggleButtons();
    global.dispatchEvent(
      new CustomEvent("stocksaero-theme-change", { detail: { theme: t } })
    );
    return t;
  }

  function toggleTheme() {
    const next = currentTheme() === "light" ? DEFAULT_THEME : "light";
    return setTheme(next);
  }

  function tradingViewTheme() {
    return currentTheme() === "light" ? "light" : "dark";
  }

  function tradingViewWidgetColors() {
    const light = currentTheme() === "light";
    return light
      ? {
          theme: "light",
          toolbar_bg: "#ffffff",
          backgroundColor: "#f4f6f8",
          gridColor: "#cbd5e1",
        }
      : {
          theme: "dark",
          toolbar_bg: "#12161c",
          backgroundColor: "#1a1f27",
          gridColor: "#2a3340",
        };
  }

  function bindToggle(btn) {
    if (!btn || btn.dataset.themeToggleBound === "1") return;
    btn.dataset.themeToggleBound = "1";
    btn.setAttribute("data-theme-toggle", "1");
    btn.classList.add("btn-theme-toggle");
    if (!btn.querySelector(".theme-icon")) {
      btn.insertAdjacentHTML("afterbegin", THEME_ICON);
    }
    btn.addEventListener("click", () => toggleTheme());
    syncToggleButtons();
  }

  function initLoginToggle() {
    bindToggle(document.getElementById("btn-theme-toggle-login"));
  }

  function onReady() {
    initLoginToggle();
    syncToggleButtons();
  }

  global.StocksAeroTheme = {
    STORAGE_KEY,
    DEFAULT_THEME,
    readStored,
    getTheme: currentTheme,
    setTheme,
    toggleTheme,
    apply,
    tradingViewTheme,
    tradingViewWidgetColors,
    bindToggle,
    initLoginToggle,
    THEME_ICON,
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", onReady);
  } else {
    onReady();
  }
})(window);