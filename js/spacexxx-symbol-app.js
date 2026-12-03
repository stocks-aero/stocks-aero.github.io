/**
 * SPACEXXX individual symbol page — chart, snapshot card, MCP placeholder
 */
(function () {
  if (!window.StocksAeroAuth?.requireAuth("../../index.html")) return;

  const data = window.SPACEXXX_DATA;
  if (!data) return;

  const symbolId = document.body.getAttribute("data-symbol-id");
  const symbol = data.symbols.find((s) => s.id === symbolId);
  if (!symbol) return;

  const INTERVAL_MAP = { "15m": "15", "1H": "60", "1D": "D", "1W": "W" };

  const $ = (id) => document.getElementById(id);

  let chartSymbol = symbol.chart.defaultSymbol;
  let chartInterval = "1D";

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderTickerNav() {
    const nav = $("spacexxx-ticker-nav");
    if (!nav) return;
    nav.innerHTML = data.symbols
      .map((s) => {
        const active = s.id === symbolId ? " active" : "";
        return `<a class="spacexxx-ticker-link${active}" href="../${escapeHtml(s.slug)}/"${s.id === symbolId ? ' aria-current="page"' : ""}>${escapeHtml(s.id)}</a>`;
      })
      .join("");
  }

  function renderHero() {
    const lead = $("spacexxx-symbol-lead");
    const r = symbol.referenceNotes;
    if (lead) {
      lead.textContent =
        r.whatItIs ||
        `${symbol.nameAsShown} — ${symbol.groupBadge}. Chart uses probable TradingView symbol ${chartSymbol} (${data.referenceLabel}).`;
    }
    const note = $("spacexxx-chart-note");
    if (note) {
      note.textContent = `${data.referenceLabel}: default chart symbol is ${chartSymbol}. Use the selector to try alternate venues (e.g. BINANCE:SPCXUSDT.P).`;
    }
  }

  function renderSnapshotCard() {
    const card = $("spacexxx-snapshot-card");
    const snap = symbol.screenshotSnapshot;
    if (!card) return;
    const sign = snap.changeAbs >= 0 ? "+" : "";
    card.innerHTML = `
      <h2>Watchlist snapshot</h2>
      <p class="spacexxx-card-label">${escapeHtml(snap.label || data.snapshotLabel)}</p>
      <dl class="spacexxx-dl">
        <div><dt>Ticker</dt><dd class="tabular-nums">${escapeHtml(symbol.id)}</dd></div>
        <div><dt>Last</dt><dd class="tabular-nums">${escapeHtml(snap.last)} ${escapeHtml(symbol.currency)}</dd></div>
        <div><dt>Change</dt><dd class="tabular-nums">${sign}${escapeHtml(snap.changeAbs)} (${sign}${escapeHtml(snap.changePercent)}%)</dd></div>
        <div><dt>Group</dt><dd><span class="spacexxx-pill spacexxx-pill-${escapeHtml(symbol.group)}">${escapeHtml(symbol.groupBadge)}</span></dd></div>
      </dl>
    `;
  }

  function renderReferenceCard() {
    const card = $("spacexxx-reference-card");
    const r = symbol.referenceNotes;
    if (!card) return;
    const rows = [
      ["Instrument", r.instrumentLabel],
      ["Issuer", r.issuer],
      ["Conversion ratio", r.conversionRatio],
      ["Probable exchange", r.probableExchange],
      ["Chart default", symbol.chart.defaultSymbol],
    ].filter(([, v]) => v);

    card.innerHTML = `
      <h2>Instrument reference</h2>
      <p class="spacexxx-card-label">${escapeHtml(data.referenceLabel)}</p>
      <dl class="spacexxx-dl">
        ${rows
          .map(
            ([k, v]) =>
              `<div><dt>${escapeHtml(k)}</dt><dd>${escapeHtml(v)}</dd></div>`
          )
          .join("")}
      </dl>
      ${r.caveat ? `<p class="spacexxx-caveat">${escapeHtml(r.caveat)}</p>` : ""}
    `;
  }

  function renderMcpCard() {
    const card = $("spacexxx-mcp-card");
    const m = symbol.mcpLive;
    if (!card) return;
    card.innerHTML = `
      <h2>TradingView MCP live metrics</h2>
      <p class="spacexxx-mcp-status" data-mcp-status="${escapeHtml(m.status)}">Status: ${escapeHtml(m.resolutionStatus || "unresolved")} — pending quota reset</p>
      <ul class="spacexxx-mcp-placeholders">
        <li><strong>OHLCV</strong> — <span class="spacexxx-placeholder">not loaded</span></li>
        <li><strong>Technicals rating</strong> — <span class="spacexxx-placeholder">not loaded</span></li>
        <li><strong>News</strong> — <span class="spacexxx-placeholder">not loaded</span></li>
      </ul>
      <p>${escapeHtml(m.message)}</p>
    `;
  }

  function fillSymbolSelect() {
    const sel = $("spacexxx-symbol-select");
    if (!sel) return;
    sel.innerHTML = symbol.chart.candidates
      .map(
        (c) =>
          `<option value="${escapeHtml(c)}"${c === chartSymbol ? " selected" : ""}>${escapeHtml(c)}</option>`
      )
      .join("");
    sel.addEventListener("change", () => {
      chartSymbol = sel.value;
      mountChart();
    });
  }

  function bindIntervalTabs() {
    const tabs = $("spacexxx-interval-tabs");
    if (!tabs) return;
    tabs.addEventListener("click", (e) => {
      const btn = e.target.closest("button[data-interval]");
      if (!btn) return;
      chartInterval = btn.getAttribute("data-interval");
      tabs.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      mountChart();
    });
  }

  function mountChart() {
    const host = $("spacexxx-chart-host");
    const offline = $("spacexxx-chart-offline-notice");
    if (!host) return;

    host.innerHTML =
      '<div id="spacexxx-tv-advanced-chart" style="height:100%;width:100%"></div>';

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
      new TradingView.widget({
        autosize: true,
        symbol: chartSymbol,
        interval: INTERVAL_MAP[chartInterval] || "D",
        timezone: "Etc/UTC",
        theme: tvColors.theme,
        style: "1",
        locale: "en",
        toolbar_bg: tvColors.toolbar_bg,
        enable_publishing: false,
        hide_top_toolbar: false,
        hide_side_toolbar: false,
        allow_symbol_change: true,
        container_id: "spacexxx-tv-advanced-chart",
        studies: ["Volume@tv-basicstudies"],
        backgroundColor: tvColors.backgroundColor,
        gridColor: tvColors.gridColor,
      });
    } catch {
      if (offline) offline.hidden = false;
    }
  }

  function waitForTv() {
    if (typeof TradingView !== "undefined") {
      mountChart();
      return;
    }
    const tvScript = document.querySelector('script[src*="s3.tradingview.com/tv.js"]');
    if (tvScript) {
      tvScript.addEventListener("load", mountChart);
      setTimeout(mountChart, 2500);
    }
  }

  renderTickerNav();
  renderHero();
  renderSnapshotCard();
  renderReferenceCard();
  renderMcpCard();
  fillSymbolSelect();
  bindIntervalTabs();
  waitForTv();
  window.addEventListener("stocksaero-theme-change", () => mountChart());
})();