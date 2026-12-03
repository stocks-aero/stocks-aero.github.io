/**
 * Shared sticky site header — primary nav, clocks, sign-out; dashboard sub-toolbar.
 */
(function (global) {
  const NAV_ITEMS = [
    {
      id: "dashboard",
      label: "Dashboard",
      href: (root) => `${root}dashboard.html`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>`,
    },
    {
      id: "tesla",
      label: "Tesla",
      href: (root) => `${root}tesla/`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M5 17h14l-1.5-9H6.5L5 17z"/><path d="M7 8l1-3h8l1 3"/><circle cx="7.5" cy="17.5" r="1.5"/><circle cx="16.5" cy="17.5" r="1.5"/></svg>`,
    },
    {
      id: "spacexxx",
      label: "SpaceX",
      href: (root) => `${root}SPACEXXX/`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 2l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5z"/><circle cx="12" cy="18" r="3"/></svg>`,
    },
    {
      id: "algo",
      label: "Algo",
      href: (root) => `${root}Algo/`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="6" cy="6" r="2"/><circle cx="18" cy="6" r="2"/><circle cx="12" cy="18" r="2"/><path d="M8 6h8M7 8l4 8M17 8l-4 8"/></svg>`,
    },
    {
      id: "tradingview",
      label: "TradingView",
      href: (root) => `${root}TradingViewMCP/`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 18l5-7 4 5 7-11"/></svg>`,
    },
    {
      id: "moomoo",
      label: "Moomoo",
      href: (root) => `${root}MoomooMCP/`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="3" y="7" width="18" height="12" rx="2"/><path d="M7 7V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v2"/></svg>`,
    },
    {
      id: "mcp",
      label: "MCP Reference",
      href: (root) => `${root}MCP_details/`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M4 5h16v14H4z"/><path d="M8 9h8M8 13h5"/></svg>`,
    },
    {
      id: "grokbots",
      label: "Grok Bots",
      href: (root) => `${root}GrokBots/`,
      icon: `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="5" y="8" width="14" height="11" rx="2"/><circle cx="9" cy="13" r="1"/><circle cx="15" cy="13" r="1"/><path d="M9 17h6M12 8V5"/></svg>`,
    },
  ];

  const SIGN_OUT_ICON = `<svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>`;

  function inferRootFromScript(script) {
    const src = script.getAttribute("src") || "js/nav.js";
    return src.replace(/js\/nav\.js(\?.*)?$/, "");
  }

  function renderPrimaryNav(root, activeId) {
    return NAV_ITEMS.map((item) => {
      const isActive = item.id === activeId;
      const cls = isActive ? "site-nav-link active" : "site-nav-link";
      const current = isActive ? ' aria-current="page"' : "";
      return `<a class="${cls}" href="${item.href(root)}"${current}>${item.icon}<span>${item.label}</span></a>`;
    }).join("");
  }

  function renderHeader(root, activeId, withDashboardToolbar) {
    const mount = document.getElementById("zone-header");
    if (!mount) return null;

    mount.classList.add("site-header");
    mount.innerHTML = `
      <div class="site-header-primary">
        <div class="site-header-brand">
          <a class="brand-mini" href="${root}dashboard.html">Stocks Aero</a>
        </div>
        <nav class="site-primary-nav" aria-label="Primary">
          ${renderPrimaryNav(root, activeId)}
        </nav>
        <div class="site-header-meta">
          <div class="clock-row" aria-live="polite">
            <div class="clock-block">
              <div class="tz-label">New York</div>
              <div class="clock-time tabular-nums" id="clock-ny">--:--:--</div>
            </div>
            <div class="clock-block">
              <div class="tz-label">Melbourne</div>
              <div class="clock-time tabular-nums" id="clock-mel">--:--:--</div>
            </div>
            <div class="clock-block">
              <div class="tz-label">Singapore</div>
              <div class="clock-time tabular-nums" id="clock-sg">--:--:--</div>
            </div>
            <div class="market-pill-wrap">
              <span class="market-pill" id="market-pill" data-session="closed">Closed</span>
              <div class="session-countdown tabular-nums" id="session-countdown">—</div>
            </div>
          </div>
          <div class="header-util">
            <button type="button" class="btn-ghost btn-theme-toggle" id="btn-theme-toggle"></button>
            <button type="button" class="btn-ghost btn-icon-text" id="btn-sign-out">${SIGN_OUT_ICON}<span>Sign out</span></button>
          </div>
        </div>
      </div>`;

    let sub = null;
    if (withDashboardToolbar) {
      sub = document.getElementById("dash-subtoolbar");
      if (!sub) {
        sub = document.createElement("div");
        sub.id = "dash-subtoolbar";
        sub.className = "dash-subtoolbar";
        mount.insertAdjacentElement("afterend", sub);
      }
      sub.innerHTML = `
        <div class="dash-subtoolbar-inner">
          <div class="search-add">
            <label class="sr-only" for="ticker-search">Add ticker</label>
            <input type="text" id="ticker-search" placeholder="Ticker" maxlength="8" />
            <button type="button" class="btn-ghost" id="add-ticker-btn">Add</button>
          </div>
          <div class="currency-toggle" role="group" aria-label="Display currency">
            <button type="button" data-currency="USD">USD</button>
            <button type="button" data-currency="AUD">AUD</button>
            <button type="button" data-currency="SGD">SGD</button>
          </div>
          <button type="button" class="btn-ghost btn-icon-text" id="btn-settings" title="API Settings">
            <svg class="nav-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 1v2M12 21v2M4.22 4.22l1.42 1.42M18.36 18.36l1.42 1.42M1 12h2M21 12h2M4.22 19.78l1.42-1.42M18.36 5.64l1.42-1.42"/></svg>
            <span>API Settings</span>
          </button>
        </div>`;
    }
    return { mount, sub };
  }

  function bindSignOut(root) {
    const btn = document.getElementById("btn-sign-out");
    if (!btn || btn.dataset.bound === "1") return;
    btn.dataset.bound = "1";
    btn.addEventListener("click", () => {
      global.StocksAeroAuth?.clearSession();
      global.location.replace(`${root}index.html`);
    });
  }

  function initFromScript(script) {
    const root = script.getAttribute("data-root") || inferRootFromScript(script);
    const activeId = script.getAttribute("data-active") || "dashboard";
    const withDashboardToolbar =
      script.getAttribute("data-dashboard-toolbar") === "1" ||
      script.getAttribute("data-dashboard-toolbar") === "true";

    renderHeader(root, activeId, withDashboardToolbar);
    bindSignOut(root);
    global.StocksAeroTheme?.bindToggle(document.getElementById("btn-theme-toggle"));

    if (global.StocksAeroMarket?.startClockLoop) {
      global.StocksAeroMarket.startClockLoop();
    }
  }

  const script = document.currentScript;
  if (script) {
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => initFromScript(script));
    } else {
      initFromScript(script);
    }
  }

  global.StocksAeroNav = { NAV_ITEMS, renderHeader, initFromScript };
})(window);