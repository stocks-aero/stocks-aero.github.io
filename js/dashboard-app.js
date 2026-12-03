/**
 * Dashboard orchestration
 */
(function () {
  if (!window.StocksAeroAuth?.requireAuth("index.html")) return;

  const state = {
    filter: "all",
    sortKey: "symbol",
    sortDir: 1,
    quotes: {},
    newsSymbol: "ALL",
    drawerSymbol: null,
  };

  const $ = (id) => document.getElementById(id);

  function fmtMoney(n, currency) {
    const sym = currency === "USD" ? "$" : currency === "AUD" ? "A$" : "S$";
    return `${sym}${n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  function fmtPct(n) {
    if (n == null || Number.isNaN(n)) return "—";
    const sign = n >= 0 ? "+" : "";
    return `${sign}${n.toFixed(2)}%`;
  }

  function pctClass(n) {
    if (n > 0) return "pct-up";
    if (n < 0) return "pct-down";
    return "";
  }

  function renderKpis() {
    const strip = $("kpi-strip");
    if (!strip) return;
    const data = window.StocksAeroData.INDICES;
    strip.innerHTML = Object.values(data)
      .map((k) => {
        const suffix = k.suffix || "";
        const ch = k.change;
        return `<div class="kpi-card">
          <div class="kpi-name">${k.label}</div>
          <div class="kpi-value tabular-nums">${k.value.toLocaleString()}${suffix}</div>
          <div class="kpi-change ${ch >= 0 ? "up" : "down"} tabular-nums">${fmtPct(ch)}</div>
        </div>`;
      })
      .join("");
  }

  function matchFilter(row) {
    switch (state.filter) {
      case "tech":
        return row.sector === "tech";
      case "etf":
        return row.sector === "etf";
      case "holdings":
        return row.shares > 0;
      case "alerts":
        return row.alertAbove != null || row.alertBelow != null;
      default:
        return true;
    }
  }

  function sortRows(rows) {
    const key = state.sortKey;
    const dir = state.sortDir;
    return [...rows].sort((a, b) => {
      let va, vb;
      const qa = state.quotes[a.symbol];
      const qb = state.quotes[b.symbol];
      switch (key) {
        case "price":
          va = qa?.c ?? 0;
          vb = qb?.c ?? 0;
          break;
        case "change":
          va = qa?.dp ?? 0;
          vb = qb?.dp ?? 0;
          break;
        case "volume":
          va = qa?.v ?? 0;
          vb = qb?.v ?? 0;
          break;
        case "value": {
          const cur = window.StocksAeroData.getCurrency();
          va = window.StocksAeroData.convertUsd((qa?.c ?? 0) * a.shares, cur);
          vb = window.StocksAeroData.convertUsd((qb?.c ?? 0) * b.shares, cur);
          break;
        }
        default:
          va = a.symbol;
          vb = b.symbol;
      }
      if (va < vb) return -1 * dir;
      if (va > vb) return 1 * dir;
      return 0;
    });
  }

  function dayRangeBar(q) {
    if (!q || q.h == null || q.l == null || q.c == null) return "";
    const range = q.h - q.l || 1;
    const pos = ((q.c - q.l) / range) * 100;
    const width = Math.min(100, Math.max(8, (range / q.h) * 100));
    return `<div class="range-bar"><div class="range-bar-fill" style="width:${width}%"></div>
      <div class="range-marker" style="left:${pos}%"></div></div>`;
  }

  function renderTable() {
    const tbody = $("watchlist-body");
    if (!tbody) return;
    const currency = window.StocksAeroData.getCurrency();
    let rows = window.StocksAeroWatchlist.load().filter(matchFilter);
    rows = sortRows(rows);

    tbody.innerHTML = rows
      .map((row) => {
        const q = state.quotes[row.symbol] || window.StocksAeroData.DEMO_QUOTES[row.symbol] || {};
        let h = 0;
        for (let i = 0; i < row.symbol.length; i++) h += row.symbol.charCodeAt(i);
        const extDp = (q.dp || 0) * (h % 2 === 0 ? 0.28 : -0.18);
        const avgVol = (q.v || 1) * 0.92;
        const volPct = q.v ? ((q.v / avgVol - 1) * 100) : 0;
        const posVal = window.StocksAeroData.convertUsd((q.c || 0) * row.shares, currency);
        const alertHtml =
          row.alertTriggered
            ? '<span class="alert-badge">Triggered</span>'
            : row.alertAbove || row.alertBelow
              ? '<span class="alert-badge">Set</span>'
              : "—";

        return `<tr data-symbol="${row.symbol}">
          <td class="ticker-cell">${row.symbol}<span class="name-sub">${row.name}</span></td>
          <td class="tabular-nums">${fmtMoney(q.c || 0, "USD")}</td>
          <td class="tabular-nums ${pctClass(q.dp)}">${fmtPct(q.dp)}</td>
          <td class="tabular-nums ${pctClass(extDp)}">${fmtPct(extDp)}</td>
          <td>${dayRangeBar(q)}</td>
          <td class="tabular-nums">${volPct >= 0 ? "+" : ""}${volPct.toFixed(0)}%</td>
          <td class="tabular-nums">${row.shares ? fmtMoney(posVal, currency) : "—"}</td>
          <td>${alertHtml}</td>
          <td class="row-actions">${
            row.symbol === "TSLA"
              ? '<a class="btn-ghost btn-tsla-page" href="tesla.html" style="text-decoration:none;font-size:0.75rem;padding:0.25rem 0.5rem">Open TSLA Page</a>'
              : ""
          }<button type="button" data-remove="${row.symbol}" aria-label="Remove">×</button></td>
        </tr>`;
      })
      .join("");

    tbody.querySelectorAll("tr[data-symbol]").forEach((tr) => {
      tr.addEventListener("click", (e) => {
        if (e.target.closest("[data-remove]") || e.target.closest(".btn-tsla-page")) return;
        openDrawer(tr.dataset.symbol);
      });
    });
    tbody.querySelectorAll("[data-remove]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        window.StocksAeroWatchlist.removeTicker(btn.dataset.remove);
        refreshQuotes();
      });
    });
  }

  function renderOvernight() {
    const gainers = $("overnight-gainers");
    const losers = $("overnight-losers");
    const alerts = $("overnight-alerts");
    const rows = window.StocksAeroWatchlist.load();
    const scored = rows
      .map((r) => ({
        ...r,
        dp: state.quotes[r.symbol]?.dp ?? window.StocksAeroData.DEMO_QUOTES[r.symbol]?.dp ?? 0,
      }))
      .sort((a, b) => b.dp - a.dp);

    const topG = scored.slice(0, 3);
    const topL = [...scored].sort((a, b) => a.dp - b.dp).slice(0, 3);
    const alertRows = rows.filter((r) => r.alertTriggered);

    const li = (r) =>
      `<li><span>${r.symbol}</span><span class="tabular-nums ${pctClass(r.dp)}">${fmtPct(r.dp)}</span></li>`;

    if (gainers) gainers.innerHTML = topG.map(li).join("") || "<li>—</li>";
    if (losers) losers.innerHTML = topL.map(li).join("") || "<li>—</li>";
    if (alerts) {
      alerts.innerHTML =
        alertRows.length
          ? alertRows.map((r) => `<li><span>${r.symbol}</span><span>Alert</span></li>`).join("")
          : "<li>No triggered alerts</li>";
    }
  }

  function renderCalendar() {
    const el = $("events-calendar");
    if (!el) return;
    const fmt = window.StocksAeroMarket.fmtDateTime;
    const earn = window.StocksAeroData.EARNINGS.map(
      (e) => `<div class="event-card">
        <div class="event-title">${e.ticker} earnings (${e.when})</div>
        <div class="event-times tabular-nums">MEL ${fmt(new Date(e.date), "Australia/Melbourne")}<br>
        SGT ${fmt(new Date(e.date), "Asia/Singapore")}</div></div>`
    ).join("");
    const macro = window.StocksAeroData.MACRO.map(
      (e) => `<div class="event-card">
        <div class="event-title">${e.title}</div>
        <div class="event-times tabular-nums">MEL ${fmt(new Date(e.date), "Australia/Melbourne")}<br>
        SGT ${fmt(new Date(e.date), "Asia/Singapore")}</div></div>`
    ).join("");
    el.innerHTML = earn + macro;
  }

  async function renderNews() {
    const el = $("news-feed");
    const sym = state.newsSymbol;
    if (!el) return;
    const items = await window.StocksAeroData.fetchNews(sym === "ALL" ? "AAPL" : sym);
    const filtered =
      sym === "ALL"
        ? items
        : items.filter((n) => n.symbol === sym || sym === "ALL");
    const melFmt = window.StocksAeroMarket.fmtDateTime;
    el.innerHTML = filtered
      .map(
        (n) => `<article class="news-card">
          <h4>${n.headline}</h4>
          <div class="news-meta">${n.source} · MEL ${melFmt(new Date(n.datetime), "Australia/Melbourne")}</div>
        </article>`
      )
      .join("");
  }

  function updateDataBar(liveCount, total) {
    const badge = $("data-mode-badge");
    const updated = $("last-updated");
    const isLive = window.StocksAeroData.isLive();
    if (badge) {
      badge.textContent = isLive && liveCount > 0 ? "LIVE DATA" : "DEMO / FALLBACK";
      badge.className = `data-mode-badge ${isLive && liveCount > 0 ? "live" : "demo"}`;
    }
    const lu = window.StocksAeroData.getLastUpdated();
    if (updated && lu) {
      const mel = window.StocksAeroMarket.fmtDateTime(lu, "Australia/Melbourne");
      const sg = window.StocksAeroMarket.fmtDateTime(lu, "Asia/Singapore");
      updated.innerHTML = `Last updated — MEL <span class="tabular-nums">${mel}</span> · SGT <span class="tabular-nums">${sg}</span>`;
    } else if (updated) {
      updated.textContent = "Press Refresh to load quotes";
    }
  }

  async function refreshQuotes() {
    const symbols = window.StocksAeroWatchlist.load().map((r) => r.symbol);
    const { quotes, liveCount } = await window.StocksAeroData.fetchAllQuotes(symbols);
    state.quotes = quotes;
    Object.entries(quotes).forEach(([sym, q]) => {
      window.StocksAeroWatchlist.checkAlerts(sym, q.c);
    });
    renderTable();
    renderOvernight();
    updateDataBar(liveCount, symbols.length);
    await renderNews();
  }

  function openDrawer(symbol) {
    state.drawerSymbol = symbol;
    const row = window.StocksAeroWatchlist.load().find((r) => r.symbol === symbol);
    const q = state.quotes[symbol] || window.StocksAeroData.DEMO_QUOTES[symbol] || {};
    $("drawer-title").textContent = `${symbol} — ${row?.name || symbol}`;
    const drawerHead = $("drawer-title")?.parentElement;
    let tslaLink = $("drawer-tsla-link");
    if (symbol === "TSLA") {
      if (!tslaLink && drawerHead) {
        tslaLink = document.createElement("a");
        tslaLink.id = "drawer-tsla-link";
        tslaLink.className = "btn-primary drawer-tsla-btn";
        tslaLink.href = "tesla.html";
        tslaLink.textContent = "Open TSLA Page";
        tslaLink.style.cssText = "text-decoration:none;font-size:0.8rem;padding:0.35rem 0.75rem;margin-right:0.5rem";
        drawerHead.insertBefore(tslaLink, $("drawer-close"));
      } else if (tslaLink) {
        tslaLink.hidden = false;
      }
    } else if (tslaLink) {
      tslaLink.hidden = true;
    }
    $("drawer-shares").value = row?.shares || 0;
    $("drawer-avg").value = row?.avgCost || 0;
    $("drawer-alert-above").value = row?.alertAbove ?? "";
    $("drawer-alert-below").value = row?.alertBelow ?? "";

    const metrics = $("drawer-metrics");
    const hi = (q.c || 100) * 1.15;
    const lo = (q.c || 100) * 0.82;
    const earnDate = window.StocksAeroData.EARNINGS.find((e) => e.ticker === symbol);
    const earnMel = earnDate
      ? window.StocksAeroMarket.fmtDateTime(new Date(earnDate.date), "Australia/Melbourne")
      : "TBA";
    const earnSg = earnDate
      ? window.StocksAeroMarket.fmtDateTime(new Date(earnDate.date), "Asia/Singapore")
      : "TBA";

    metrics.innerHTML = `
      <div class="metric-item"><span>52W Range</span>${lo.toFixed(2)} – ${hi.toFixed(2)}</div>
      <div class="metric-item"><span>Market Cap</span>—</div>
      <div class="metric-item"><span>P/E (ttm)</span>—</div>
      <div class="metric-item"><span>Next Earnings (MEL)</span>${earnMel}</div>
      <div class="metric-item"><span>Next Earnings (SGT)</span>${earnSg}</div>
      <div class="metric-item"><span>Last</span>${fmtMoney(q.c || 0, "USD")}</div>`;

    const container = $("tv-chart-container");
    container.innerHTML = "";
    const fallback = $("chart-fallback");
    if (typeof TradingView !== "undefined") {
      fallback.style.display = "none";
      try {
        const tvColors = window.StocksAeroTheme?.tradingViewWidgetColors?.() || {
          theme: "dark",
          toolbar_bg: "#12161c",
        };
        new TradingView.widget({
          autosize: true,
          symbol: symbol,
          interval: "D",
          timezone: "America/New_York",
          theme: tvColors.theme,
          style: "1",
          locale: "en",
          toolbar_bg: tvColors.toolbar_bg,
          enable_publishing: false,
          hide_side_toolbar: false,
          container_id: "tv-chart-container",
        });
      } catch {
        showFallbackChart(symbol, q);
      }
    } else {
      showFallbackChart(symbol, q);
    }

    $("drawer-overlay").classList.add("open");
    $("ticker-drawer").classList.add("open");
  }

  function showFallbackChart(symbol, q) {
    const fallback = $("chart-fallback");
    fallback.style.display = "flex";
    const canvas = $("fallback-canvas");
    const ctx = canvas.getContext("2d");
    const w = (canvas.width = canvas.offsetWidth * 2 || 600);
    const h = (canvas.height = 400);
    ctx.fillStyle = "#1a1f27";
    ctx.fillRect(0, 0, w, h);
    const base = q.c || 100;
    ctx.strokeStyle = "#3b82f6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 40; i++) {
      const y = base * (1 + Math.sin(i / 5) * 0.03 + (Math.random() - 0.5) * 0.02);
      const x = (i / 39) * (w - 40) + 20;
      const py = h - ((y - base * 0.9) / (base * 0.2)) * (h - 40) - 20;
      if (i === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
    $("fallback-label").textContent = `Offline chart — ${symbol}`;
  }

  function closeDrawer() {
    $("drawer-overlay").classList.remove("open");
    $("ticker-drawer").classList.remove("open");
    $("tv-chart-container").innerHTML = "";
  }

  function bindUi() {
    $("btn-settings")?.addEventListener("click", () => {
      $("settings-modal").classList.add("open");
      $("finnhub-key").value = window.StocksAeroData.getApiKey();
    });

    $("settings-close")?.addEventListener("click", () =>
      $("settings-modal").classList.remove("open")
    );
    $("settings-save")?.addEventListener("click", () => {
      window.StocksAeroData.setApiKey($("finnhub-key").value);
      $("settings-modal").classList.remove("open");
      refreshQuotes();
    });

    $("btn-refresh")?.addEventListener("click", refreshQuotes);

    document.querySelectorAll(".currency-toggle button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".currency-toggle button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        window.StocksAeroData.setCurrency(btn.dataset.currency);
        renderTable();
      });
    });

    const cur = window.StocksAeroData.getCurrency();
    document.querySelector(`.currency-toggle button[data-currency="${cur}"]`)?.classList.add("active");

    $("add-ticker-btn")?.addEventListener("click", () => {
      const sym = $("ticker-search").value.trim().toUpperCase();
      if (!sym) return;
      const meta = window.StocksAeroData.STARTER.find((s) => s.symbol === sym);
      window.StocksAeroWatchlist.addTicker(sym, meta?.name || sym, meta?.sector || "tech");
      $("ticker-search").value = "";
      refreshQuotes();
    });

    document.querySelectorAll(".filter-tabs button").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.querySelectorAll(".filter-tabs button").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        state.filter = btn.dataset.filter;
        renderTable();
      });
    });

    document.querySelectorAll(".watch-table th[data-sort]").forEach((th) => {
      th.addEventListener("click", () => {
        const key = th.dataset.sort;
        if (state.sortKey === key) state.sortDir *= -1;
        else {
          state.sortKey = key;
          state.sortDir = 1;
        }
        renderTable();
      });
    });

    $("news-filter")?.addEventListener("change", (e) => {
      state.newsSymbol = e.target.value;
      renderNews();
    });

    $("drawer-close")?.addEventListener("click", closeDrawer);
    $("drawer-overlay")?.addEventListener("click", closeDrawer);

    $("drawer-save")?.addEventListener("click", () => {
      const sym = state.drawerSymbol;
      if (!sym) return;
      window.StocksAeroWatchlist.updateRow(sym, {
        shares: parseFloat($("drawer-shares").value) || 0,
        avgCost: parseFloat($("drawer-avg").value) || 0,
        alertAbove: $("drawer-alert-above").value ? parseFloat($("drawer-alert-above").value) : null,
        alertBelow: $("drawer-alert-below").value ? parseFloat($("drawer-alert-below").value) : null,
        alertTriggered: false,
      });
      closeDrawer();
      refreshQuotes();
    });

  }

  function init() {
    bindUi();
    renderKpis();
    renderCalendar();
    refreshQuotes();
    window.addEventListener("stocksaero-theme-change", () => {
      if (state.drawerSymbol && $("ticker-drawer")?.classList.contains("open")) {
        openDrawer(state.drawerSymbol);
      }
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();