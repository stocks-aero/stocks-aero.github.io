/**
 * Tesla (NASDAQ:TSLA) dedicated page — chart controls, widgets, API builder
 */
(function () {
  if (!window.StocksAeroAuth?.requireAuth("index.html")) return;

  const SYMBOL = "NASDAQ:TSLA";
  const INTERVAL_MAP = {
    "1m": "1",
    "5m": "5",
    "15m": "15",
    "1H": "60",
    "4H": "240",
    "1D": "D",
    "1W": "W",
  };

  const TIMEFRAME_SUFFIX = {
    "1D": "",
    "1H": "|60",
    "15m": "|15",
    "4H": "|240",
    "1W": "|1W",
  };

  const BUILDER_FIELDS = [
    { id: "close", label: "close", default: true },
    { id: "change", label: "change", default: true },
    { id: "change_abs", label: "change_abs", default: true },
    { id: "volume", label: "volume", default: true },
    { id: "premarket_close", label: "premarket_close", default: false },
    { id: "postmarket_close", label: "postmarket_close", default: false },
    { id: "RSI", label: "RSI", default: false, needsSuffix: true },
    { id: "MACD.macd", label: "MACD.macd", default: false, needsSuffix: true },
    { id: "EMA20", label: "EMA20", default: false, needsSuffix: true },
    { id: "EMA50", label: "EMA50", default: false, needsSuffix: true },
    { id: "SMA200", label: "SMA200", default: false, needsSuffix: true },
    { id: "Recommend.All", label: "Recommend.All", default: false, needsSuffix: true },
    { id: "market_cap_basic", label: "market_cap_basic", default: false },
    { id: "price_earnings_ttm", label: "price_earnings_ttm", default: false },
  ];

  const state = {
    timezone: "America/New_York",
    interval: "1D",
    builderTimeframe: "1D",
    studies: { ema20: false, ema50: false, rsi: false, macd: false, volume: true },
    selectedFields: new Set(
      BUILDER_FIELDS.filter((f) => f.default).map((f) => f.id)
    ),
  };

  const $ = (id) => document.getElementById(id);

  function studiesList() {
    const list = [];
    if (state.studies.volume) list.push("Volume@tv-basicstudies");
    if (state.studies.ema20) list.push("MASimple@tv-basicstudies");
    if (state.studies.ema50) list.push("MASimple@tv-basicstudies");
    if (state.studies.rsi) list.push("RSI@tv-basicstudies");
    if (state.studies.macd) list.push("MACD@tv-basicstudies");
    return list;
  }

  function mountAdvancedChart() {
    const host = $("tesla-chart-host");
    const fallback = $("tesla-chart-fallback");
    const notice = $("tesla-chart-offline-notice");
    if (!host) return;

    host.innerHTML = '<div id="tesla-tv-advanced-chart" style="height:100%;width:100%"></div>';

    const tvBlocked =
      typeof TradingView === "undefined" ||
      document.querySelector('script[src*="tradingview.com"][data-blocked]');

    if (typeof TradingView === "undefined") {
      if (notice) notice.hidden = false;
      if (fallback) {
        fallback.style.display = "flex";
        drawFallbackCanvas();
      }
      host.style.display = "none";
      return;
    }

    if (notice) notice.hidden = true;
    if (fallback) fallback.style.display = "none";
    host.style.display = "block";

    try {
      const tvColors = window.StocksAeroTheme?.tradingViewWidgetColors?.() || {
        theme: "dark",
        toolbar_bg: "#12161c",
        backgroundColor: "#1a1f27",
        gridColor: "#2a3340",
      };
      new TradingView.widget({
        autosize: true,
        symbol: SYMBOL,
        interval: INTERVAL_MAP[state.interval] || "D",
        timezone: state.timezone,
        theme: tvColors.theme,
        style: "1",
        locale: "en",
        toolbar_bg: tvColors.toolbar_bg,
        enable_publishing: false,
        hide_top_toolbar: false,
        hide_side_toolbar: false,
        allow_symbol_change: false,
        container_id: "tesla-tv-advanced-chart",
        studies: studiesList(),
        backgroundColor: tvColors.backgroundColor,
        gridColor: tvColors.gridColor,
      });
    } catch {
      if (notice) notice.hidden = false;
      host.style.display = "none";
      if (fallback) {
        fallback.style.display = "flex";
        drawFallbackCanvas();
      }
    }
  }

  function drawFallbackCanvas() {
    const canvas = $("tesla-fallback-canvas");
    if (!canvas) return;
    const q = window.StocksAeroData?.DEMO_QUOTES?.TSLA || { c: 352 };
    const ctx = canvas.getContext("2d");
    const w = (canvas.width = (canvas.offsetWidth || 600) * 2);
    const h = (canvas.height = 480);
    ctx.fillStyle = "#1a1f27";
    ctx.fillRect(0, 0, w, h);
    const base = q.c;
    ctx.strokeStyle = "#ef4444";
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 50; i++) {
      const y = base * (1 + Math.sin(i / 4) * 0.04 + (Math.random() - 0.5) * 0.015);
      const x = (i / 49) * (w - 40) + 20;
      const py = h - ((y - base * 0.88) / (base * 0.24)) * (h - 40) - 20;
      if (i === 0) ctx.moveTo(x, py);
      else ctx.lineTo(x, py);
    }
    ctx.stroke();
    const label = $("tesla-fallback-label");
    if (label) {
      label.textContent = `Offline fallback — NASDAQ:TSLA · ${state.interval} · ${state.timezone}`;
    }
  }

  function renderSessionCard() {
    const el = $("tsla-session-card");
    if (!el || !window.StocksAeroMarket) return;
    const fmt = window.StocksAeroMarket.fmtDateTime;
    const session = window.StocksAeroMarket.getSession();
    const now = new Date();
    const blocks = [
      { id: "premarket", label: "Pre-Market", et: "04:00–09:30 ET" },
      { id: "regular", label: "Regular", et: "09:30–16:00 ET" },
      { id: "afterhours", label: "After-Hours", et: "16:00–20:00 ET" },
    ];
    const active = session.id;

    function sessionWindowUtc(etStartH, etStartM, etEndH, etEndM) {
      const nyDate = new Intl.DateTimeFormat("en-CA", {
        timeZone: "America/New_York",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);
      const toUtc = (h, m) => {
        const iso = `${nyDate}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`;
        let candidate = new Date(iso + "Z");
        for (let offset = -16; offset <= 16; offset++) {
          const test = new Date(candidate.getTime() + offset * 3600000);
          const p = new Intl.DateTimeFormat("en-US", {
            timeZone: "America/New_York",
            hour: "numeric",
            minute: "numeric",
            hour12: false,
          }).formatToParts(test);
          const map = Object.fromEntries(p.map((x) => [x.type, x.value]));
          if (parseInt(map.hour, 10) === h && parseInt(map.minute, 10) === m) return test;
        }
        return now;
      };
      return { start: toUtc(etStartH, etStartM), end: toUtc(etEndH, etEndM) };
    }

    const windows = {
      premarket: sessionWindowUtc(4, 0, 9, 30),
      regular: sessionWindowUtc(9, 30, 16, 0),
      afterhours: sessionWindowUtc(16, 0, 20, 0),
    };

    el.innerHTML = blocks
      .map((b) => {
        const w = windows[b.id];
        const mel = `${fmt(w.start, "Australia/Melbourne")} → ${fmt(w.end, "Australia/Melbourne")}`;
        const sg = `${fmt(w.start, "Asia/Singapore")} → ${fmt(w.end, "Asia/Singapore")}`;
        const cur = active === b.id ? ' class="session-active"' : "";
        return `<motionless class="session-card-row"${cur}>
          <div class="session-card-title">${b.label} <span class="session-et">${b.et}</span></div>
          <div class="session-card-times tabular-nums"><span>MEL</span> ${mel}</div>
          <div class="session-card-times tabular-nums"><span>SGT</span> ${sg}</div>
        </motionless>`;
      })
      .join("")
      .replace(/<motionless/g, "<div")
      .replace(/<\/motionless>/g, "</div>");
  }

  function columnListForBuilder() {
    const suffix = TIMEFRAME_SUFFIX[state.builderTimeframe] || "";
    return [...state.selectedFields].map((id) => {
      const meta = BUILDER_FIELDS.find((f) => f.id === id);
      if (meta?.needsSuffix && suffix) return `${id}${suffix}`;
      return id;
    });
  }

  function scannerBody() {
    return {
      symbols: { tickers: [SYMBOL], query: { types: [] } },
      columns: columnListForBuilder(),
      options: { lang: "en" },
    };
  }

  function updateBuilderSnippets() {
    const body = scannerBody();
    const json = JSON.stringify(body, null, 2);
    const cols = body.columns.map((c) => `"${c}"`).join(", ");

    const curl = `curl -s -X POST 'https://scanner.tradingview.com/america/scan' \\
  -H 'Content-Type: application/json' \\
  -d '${JSON.stringify(body)}'`;

    const pyPayload = JSON.stringify(body, null, 4)
      .replace(/true/g, "True")
      .replace(/false/g, "False")
      .replace(/null/g, "None");
    const py = `import requests

url = "https://scanner.tradingview.com/america/scan"
payload = ${pyPayload}

resp = requests.post(url, json=payload, timeout=30)
resp.raise_for_status()
data = resp.json()
row = data["data"][0] if data.get("data") else None
print("columns:", payload["columns"])
print("values:", row["d"] if row else None)`;

    const node = `const url = "https://scanner.tradingview.com/america/scan";
const payload = ${JSON.stringify(body, null, 2)};

const res = await fetch(url, {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify(payload),
});
if (!res.ok) throw new Error(\`Scanner \${res.status}\`);
const data = await res.json();
const row = data.data?.[0];
console.log("columns:", [${cols}]);
console.log("values:", row?.d);`;

    const set = (id, text) => {
      const pre = $(id);
      if (pre) pre.textContent = text;
    };
    set("snippet-curl", curl);
    set("snippet-python", py);
    set("snippet-node", node);
    set("snippet-json-note", json);
  }

  function flashCopied(btn) {
    const prev = btn.textContent;
    btn.textContent = "Copied!";
    setTimeout(() => {
      btn.textContent = prev;
    }, 1500);
  }

  async function copyText(text, btn) {
    const fallback = () => {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand("copy")) flashCopied(btn);
        else btn.textContent = "Copy failed";
      } catch {
        btn.textContent = "Copy failed";
      }
      document.body.removeChild(ta);
    };
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        flashCopied(btn);
        return;
      }
    } catch {
      /* use fallback */
    }
    fallback();
  }

  function bindCopyButtons() {
    document.querySelectorAll("[data-copy-target]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.copyTarget;
        const pre = $(id);
        if (pre) copyText(pre.textContent, btn);
      });
    });
  }

  function renderBuilderFieldToggles() {
    const wrap = $("builder-field-toggles");
    if (!wrap) return;
    wrap.innerHTML = BUILDER_FIELDS.map(
      (f) => `<label class="builder-chip">
        <input type="checkbox" data-field="${f.id}" ${state.selectedFields.has(f.id) ? "checked" : ""} />
        <span>${f.label}</span>
      </label>`
    ).join("");
    wrap.querySelectorAll("input[data-field]").forEach((inp) => {
      inp.addEventListener("change", () => {
        const id = inp.dataset.field;
        if (inp.checked) state.selectedFields.add(id);
        else state.selectedFields.delete(id);
        if (!state.selectedFields.size) {
          state.selectedFields.add("close");
          inp.checked = true;
        }
        updateBuilderSnippets();
      });
    });
  }

  function bindChartControls() {
    document.querySelectorAll("[data-tz]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.timezone = btn.dataset.tz;
        document.querySelectorAll("[data-tz]").forEach((b) => b.classList.toggle("active", b === btn));
        mountAdvancedChart();
      });
    });

    document.querySelectorAll("[data-interval]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.interval = btn.dataset.interval;
        document
          .querySelectorAll("[data-interval]")
          .forEach((b) => b.classList.toggle("active", b === btn));
        mountAdvancedChart();
      });
    });

    document.querySelectorAll("[data-study]").forEach((inp) => {
      inp.addEventListener("change", () => {
        state.studies[inp.dataset.study] = inp.checked;
        mountAdvancedChart();
      });
    });

    const tf = $("builder-timeframe");
    tf?.addEventListener("change", () => {
      state.builderTimeframe = tf.value;
      updateBuilderSnippets();
    });
  }

  function detectScriptBlocked() {
    const tvScript = document.querySelector('script[src*="s3.tradingview.com/tv.js"]');
    if (!tvScript) return;
    const deadline = Date.now() + 8000;
    const tick = () => {
      if (typeof TradingView !== "undefined") {
        mountAdvancedChart();
        return;
      }
      if (Date.now() < deadline) {
        setTimeout(tick, 250);
        return;
      }
      tvScript.setAttribute("data-blocked", "1");
      mountAdvancedChart();
    };
    if (tvScript.addEventListener) {
      tvScript.addEventListener("error", () => {
        tvScript.setAttribute("data-blocked", "1");
        mountAdvancedChart();
      });
    }
    tick();
  }

  function init() {
    bindChartControls();
    bindCopyButtons();
    renderBuilderFieldToggles();
    updateBuilderSnippets();
    renderSessionCard();
    setInterval(renderSessionCard, 60000);
    detectScriptBlocked();
    window.addEventListener("stocksaero-theme-change", () => mountAdvancedChart());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();