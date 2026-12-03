/**
 * SPACEXXX summary index — comparison table, group overview, preview chart
 */
(function () {
  if (!window.StocksAeroAuth?.requireAuth("../index.html")) return;

  const data = window.SPACEXXX_DATA;
  if (!data) return;

  const INTERVAL_MAP = { "15m": "15", "1H": "60", "1D": "D", "1W": "W" };

  const $ = (id) => document.getElementById(id);

  function fmtChange(changeAbs, changePct) {
    const sign = changeAbs >= 0 ? "+" : "";
    return `${sign}${changeAbs} (${sign}${changePct}%)`;
  }

  function fmtPrice(symbol) {
    const last = symbol.screenshotSnapshot.last;
    const cur = symbol.currency;
    return `${last} ${cur}`;
  }

  function issuerVenue(symbol) {
    const r = symbol.referenceNotes;
    if (r.issuer) return `${r.issuer} · ${r.conversionRatio || ""}`;
    if (r.probableExchange) return r.probableExchange;
    if (r.probableExchangeCandidates) return r.probableExchangeCandidates.join("; ");
    return "—";
  }

  function renderOverview() {
    const lead = $(
      "spacexxx-overview-lead"
    );
    if (lead) {
      lead.textContent =
        "Eight TradingView watchlist rows tied to Space Exploration Technologies Corp.: five Thai SET depositary receipts quoted in baht at conversion ratios from 1,000:1 to 3,000:1 (screenshot range about 1.54–4.62 THB), and three USD/USDT-linked derivatives near 135–136 (crypto perpetuals and CME single-stock futures).";
    }
    const banner = $("spacexxx-honesty-banner");
    if (banner) {
      banner.innerHTML =
        `<strong>${escapeHtml(data.snapshotLabel)}</strong> — prices and changes in the table below are from the user's watchlist screenshot, not live quotes. ` +
        `<strong>${escapeHtml(data.referenceLabel)}</strong> — issuer, exchange, and chart symbol paths are compiled from public sources until TradingView MCP can resolve them.`;
    }
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderGroups() {
    const grid = $("spacexxx-groups-grid");
    const comp = data.instrumentComparison;
    if (!grid || !comp?.groups) return;
    grid.innerHTML = comp.groups
      .map(
        (g) => `
      <article class="spacexxx-group-card">
        <h3>${escapeHtml(g.group)}</h3>
        <p class="spacexxx-group-tickers tabular-nums">${escapeHtml((g.tickers || []).join(", "))}</p>
        <p>${escapeHtml(g.explanation || "")}</p>
        <p class="spacexxx-group-meta"><span class="spacexxx-pill">${escapeHtml(g.likelyCurrency || "")}</span></p>
      </article>`
      )
      .join("");
  }

  function renderTable() {
    const body = $("spacexxx-table-body");
    if (!body) return;
    body.innerHTML = data.symbols
      .map((sym) => {
        const snap = sym.screenshotSnapshot;
        const ch = fmtChange(snap.changeAbs, snap.changePercent);
        const snapLabel = snap.label || data.snapshotLabel;
        return `<tr data-ticker="${escapeHtml(sym.id)}">
        <th scope="row"><a href="./${escapeHtml(sym.slug)}/">${escapeHtml(sym.id)}</a></th>
        <td><span class="spacexxx-pill spacexxx-pill-${escapeHtml(sym.group)}">${escapeHtml(sym.groupBadge)}</span></td>
        <td class="tabular-nums" title="${escapeHtml(snapLabel)}">${escapeHtml(fmtPrice(sym))}</td>
        <td class="tabular-nums spacexxx-change-neg" title="${escapeHtml(snapLabel)}">${escapeHtml(ch)}</td>
        <td class="spacexxx-ref-cell" title="${escapeHtml(data.referenceLabel)}">${escapeHtml(issuerVenue(sym))}</td>
        <td><a href="./${escapeHtml(sym.slug)}/">Open</a></td>
      </tr>`;
      })
      .join("");
  }

  function renderMcpNote() {
    const el = $("spacexxx-mcp-note-body");
    if (!el) return;
    el.textContent =
      data.meta?.statusReason ||
      "TradingView MCP did not return live OHLCV, technicals, or news at build time (daily quota exceeded). Once the quota resets, batch calls (search_symbols, get_symbol_data_batch, get_ohlcv, get_technicals_rating, get_news) can populate live metrics on each symbol page.";
  }

  let previewSymbol = data.symbols[0]?.chart.defaultSymbol || "SET:SPACEX01";
  let previewWidget = null;

  function fillPreviewSelects() {
    const tickerSel = $("spacexxx-preview-ticker");
    const symSel = $("spacexxx-preview-symbol");
    if (!tickerSel || !symSel) return;

    tickerSel.innerHTML = data.symbols
      .map(
        (s) =>
          `<option value="${escapeHtml(s.id)}">${escapeHtml(s.id)}</option>`
      )
      .join("");

    function syncSymbolOptions(tickerId) {
      const sym = data.symbols.find((s) => s.id === tickerId) || data.symbols[0];
      symSel.innerHTML = (sym?.chart.candidates || [])
        .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`)
        .join("");
      previewSymbol = symSel.value || sym.chart.defaultSymbol;
    }

    syncSymbolOptions(tickerSel.value);
    tickerSel.addEventListener("change", () => {
      syncSymbolOptions(tickerSel.value);
      mountPreviewChart();
    });
    symSel.addEventListener("change", () => {
      previewSymbol = symSel.value;
      mountPreviewChart();
    });
  }

  function mountPreviewChart() {
    const host = $("spacexxx-preview-chart-host");
    const offline = $("spacexxx-preview-offline");
    if (!host) return;

    host.innerHTML =
      '<div id="spacexxx-preview-tv-chart" style="height:100%;width:100%"></div>';

    if (typeof TradingView === "undefined") {
      if (offline) offline.hidden = false;
      return;
    }
    if (offline) offline.hidden = true;

    try {
      const tvColors = window.StocksAeroTheme?.tradingViewWidgetColors?.() || {
        theme: "dark",
        toolbar_bg: "#12161c",
        backgroundColor: "#1a1f27",
        gridColor: "#2a3340",
      };
      previewWidget = new TradingView.widget({
        autosize: true,
        symbol: previewSymbol,
        interval: "D",
        timezone: "Etc/UTC",
        theme: tvColors.theme,
        style: "1",
        locale: "en",
        toolbar_bg: tvColors.toolbar_bg,
        enable_publishing: false,
        hide_top_toolbar: true,
        hide_side_toolbar: true,
        allow_symbol_change: true,
        container_id: "spacexxx-preview-tv-chart",
        backgroundColor: tvColors.backgroundColor,
        gridColor: tvColors.gridColor,
      });
    } catch {
      if (offline) offline.hidden = false;
    }
  }

  function waitForTvAndMount() {
    if (typeof TradingView !== "undefined") {
      mountPreviewChart();
      return;
    }
  const tvScript = document.querySelector('script[src*="s3.tradingview.com/tv.js"]');
    if (tvScript) {
      tvScript.addEventListener("load", mountPreviewChart);
      setTimeout(mountPreviewChart, 2500);
    }
  }

  renderOverview();
  renderGroups();
  renderTable();
  renderMcpNote();
  fillPreviewSelects();
  waitForTvAndMount();
  window.addEventListener("stocksaero-theme-change", () => mountPreviewChart());
})();