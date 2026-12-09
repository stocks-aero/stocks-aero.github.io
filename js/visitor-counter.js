/**
 * Per-page unique visitor badge via GoatCounter public counter API.
 * @see https://www.goatcounter.com/help/visitor-counter
 */
(function (global) {
  "use strict";

  const API_BASE = "https://stocksaero.goatcounter.com/counter/";
  const PATH_TOTAL = "TOTAL";
  const BADGE_CLASS = "sa-visitor-badge";
  const MOUNT_ID = "sa-visitor-counter-mount";

  function pagePathFromLocation() {
    let p = global.location.pathname || "/";
    if (p === "/index.html") return "/";
    if (p.endsWith("/index.html")) return p.slice(0, -"index.html".length) || "/";
    return p;
  }

  function parseCountField(raw) {
    if (raw == null || raw === "") return null;
    const n = Number(String(raw).replace(/,/g, ""));
    return Number.isFinite(n) ? n : null;
  }

  /**
   * GoatCounter documents `count` as the visitor total; `count_unique` is legacy (same value).
   */
  function parseCounterJson(data) {
    if (!data || typeof data !== "object") return null;
    const fromCount = parseCountField(data.count);
    if (fromCount != null) return fromCount;
    return parseCountField(data.count_unique);
  }

  function counterUrl(path) {
    return API_BASE + encodeURIComponent(path) + ".json";
  }

  async function fetchVisitorCount(path) {
    try {
      const res = await fetch(counterUrl(path), { credentials: "omit", cache: "default" });
      if (res.status === 404) {
        return { ok: true, path, count: 0, newPage: true, forbidden: false };
      }
      if (res.status === 403) {
        return { ok: false, path, count: null, forbidden: true, status: 403 };
      }
      if (!res.ok) {
        return { ok: false, path, count: null, forbidden: false, status: res.status };
      }
      const data = await res.json();
      const count = parseCounterJson(data);
      return {
        ok: true,
        path,
        count: count != null ? count : 0,
        newPage: false,
        forbidden: false,
      };
    } catch {
      return { ok: false, path, count: null, forbidden: false, status: 0 };
    }
  }

  async function resolveTrackedPath() {
    for (let i = 0; i < 40; i++) {
      if (global.goatcounter && typeof global.goatcounter.get_data === "function") {
        const d = global.goatcounter.get_data();
        if (d && d.p) return d.p;
      }
      await new Promise((r) => global.setTimeout(r, 50));
    }
    return pagePathFromLocation();
  }

  function formatBadgeText(result) {
    if (!result.ok) return "—";
    const n = result.count != null ? result.count : 0;
    const formatted = n.toLocaleString("en-US");
    if (result.newPage && n === 0) {
      return "👁 0 unique visitors · new page";
    }
    return "👁 " + formatted + " unique visitor" + (n === 1 ? "" : "s");
  }

  function ensureMount() {
    let mount = document.getElementById(MOUNT_ID);
    if (mount) return mount;

    mount = document.createElement("div");
    mount.id = MOUNT_ID;
    mount.className = "sa-visitor-counter";
    const badge = document.createElement("span");
    badge.className = BADGE_CLASS;
    badge.setAttribute("aria-live", "polite");
    badge.hidden = true;
    mount.appendChild(badge);

    const header = document.getElementById("zone-header");
    if (header && header.parentNode) {
      header.parentNode.insertBefore(mount, header.nextSibling);
      return mount;
    }
    const loginBrand = document.querySelector(".login-brand");
    if (loginBrand && loginBrand.parentNode) {
      loginBrand.parentNode.insertBefore(mount, loginBrand.nextSibling);
      return mount;
    }
    document.body.insertBefore(mount, document.body.firstChild);
    return mount;
  }

  function renderBadge(result) {
    const mount = ensureMount();
    const badge = mount.querySelector("." + BADGE_CLASS);
    if (!badge) return;
    if (!result.ok) {
      if (result.forbidden) {
        badge.textContent = "👁 —";
        badge.title = "Visitor counts are disabled in GoatCounter settings.";
        badge.hidden = false;
      } else {
        badge.hidden = true;
      }
      return;
    }
    badge.textContent = formatBadgeText(result);
    badge.title = "Unique visitors (GoatCounter, this page)";
    badge.hidden = false;
  }

  async function initPageBadge() {
    const path = await resolveTrackedPath();
    const result = await fetchVisitorCount(path);
    renderBadge(result);
    global.dispatchEvent(
      new CustomEvent("stocksaero:visitor-count", { detail: { path, result } })
    );
  }

  /** Run tasks with at-most `limit` concurrent async workers. */
  async function mapWithConcurrency(items, limit, fn) {
    const results = new Array(items.length);
    let next = 0;
    async function worker() {
      while (next < items.length) {
        const i = next++;
        results[i] = await fn(items[i], i);
      }
    }
    const n = Math.max(1, Math.min(limit, items.length));
    await Promise.all(Array.from({ length: n }, worker));
    return results;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      initPageBadge();
    });
  } else {
    initPageBadge();
  }

  global.StocksAeroVisitorCounter = {
    API_BASE,
    PATH_TOTAL,
    pagePathFromLocation,
    parseCounterJson,
    fetchVisitorCount,
    mapWithConcurrency,
    formatBadgeText,
    counterUrl,
  };
})(window);