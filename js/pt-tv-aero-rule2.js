/**
 * PT-TV-Aero Rule 2 — theta decay tracker (client-side, paper positions in localStorage).
 */
(function (global) {
  "use strict";

  const STORAGE_KEY = "stocksAeroRule2Positions";
  const RATE_KEY = "stocksAeroRule2RiskFree";
  const DEFAULT_RATE = 0.045;
  const DAY_MS = 86400000;

  function $(id) {
    return document.getElementById(id);
  }

  function todayMelbourne() {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
  }

  function parseIsoDate(iso) {
    const [y, m, d] = iso.split("-").map(Number);
    return Date.UTC(y, m - 1, d);
  }

  function dteFromToday(expiryIso) {
    const today = parseIsoDate(todayMelbourne());
    const exp = parseIsoDate(expiryIso);
    return Math.max(0, Math.round((exp - today) / DAY_MS));
  }

  function yearsToExpiry(dte) {
    return Math.max(dte / 365, 1 / 365 / 24);
  }

  function normCdf(x) {
    const t = 1 / (1 + 0.2316419 * Math.abs(x));
    const d = 0.3989422804014327;
    const poly =
      t *
      (0.319381530 +
        t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
    const p = 1 - d * Math.exp((-x * x) / 2) * poly;
    return x >= 0 ? p : 1 - p;
  }

  function normPdf(x) {
    return Math.exp((-x * x) / 2) / Math.sqrt(2 * Math.PI);
  }

  function blackScholes(S, K, T, r, sigma, isCall) {
    if (T <= 0 || sigma <= 0 || S <= 0 || K <= 0) {
      const intrinsic = isCall ? Math.max(S - K, 0) : Math.max(K - S, 0);
      return { price: intrinsic, thetaPerDay: 0, delta: isCall ? (S > K ? 1 : 0) : S < K ? -1 : 0 };
    }
    const sqrtT = Math.sqrt(T);
    const d1 = (Math.log(S / K) + (r + (sigma * sigma) / 2) * T) / (sigma * sqrtT);
    const d2 = d1 - sigma * sqrtT;
    const disc = Math.exp(-r * T);
    let price;
    let delta;
    if (isCall) {
      price = S * normCdf(d1) - K * disc * normCdf(d2);
      delta = normCdf(d1);
    } else {
      price = K * disc * normCdf(-d2) - S * normCdf(-d1);
      delta = normCdf(d1) - 1;
    }
    const thetaAnnual =
      (-(S * normPdf(d1) * sigma) / (2 * sqrtT) -
        (isCall ? 1 : -1) * r * K * disc * (isCall ? normCdf(d2) : normCdf(-d2))) /
      365;
    return { price: Math.max(price, 0), thetaPerDay: thetaAnnual, delta };
  }

  /** Short option: positive $/day when option bleeds (seller benefit). */
  function shortThetaPerDay(S, K, T, r, sigma, isCall) {
    const g = blackScholes(S, K, T, r, sigma, isCall);
    return -g.thetaPerDay;
  }

  function readRate() {
    try {
      const n = Number(global.localStorage.getItem(RATE_KEY));
      return Number.isFinite(n) && n >= 0 ? n : DEFAULT_RATE;
    } catch {
      return DEFAULT_RATE;
    }
  }

  function saveRate(r) {
    try {
      global.localStorage.setItem(RATE_KEY, String(r));
    } catch {
      /* ignore */
    }
  }

  function readPositions() {
    try {
      const raw = global.localStorage.getItem(STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function writePositions(list) {
    try {
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function fmtUsd(n) {
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  }

  function fmtUsd2(n) {
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  }

  function fmtPct(n) {
    if (!Number.isFinite(n)) return "—";
    return (n * 100).toFixed(1) + "%";
  }

  function analyzePosition(pos, r) {
    const dte = dteFromToday(pos.expiry);
    const T = yearsToExpiry(dte);
    const sigma = Math.max(Number(pos.iv) || 0.01, 0.01) / 100;
    const S = Number(pos.underlying) || 0;
    const K = Number(pos.strike) || 0;
    const isCall = pos.type === "short_call";
    const contracts = Math.max(1, Number(pos.contracts) || 1);
    const premium = Number(pos.premium) || 0;
    const g = blackScholes(S, K, T, r, sigma, isCall);
    const thetaShort = shortThetaPerDay(S, K, T, r, sigma, isCall);
    const thetaDayPos = thetaShort * 100 * contracts;
    const creditTotal = premium * 100 * contracts;
    const liabilityTotal = g.price * 100 * contracts;
    const decayed = Math.max(0, creditTotal - liabilityTotal);
    const decayPct = creditTotal > 0 ? decayed / creditTotal : 0;
    const halfLine = premium * 0.5;
    const profit50 = g.price <= halfLine;
    const manage21 = dte <= 21 && dte > 0;
    const gamma7 = dte < 7 && dte >= 0;
    const alert10 = K > 0 && Math.abs(S - K) / K <= 0.1;
    const stop15 = isCall ? S >= K * 1.15 : S <= K * 0.85;
    const projectedAtExpiry = Math.max(0, creditTotal - (dte > 0 ? thetaDayPos * dte : 0));

    return {
      dte,
      optionValue: g.price,
      thetaDayPos,
      creditTotal,
      liabilityTotal,
      decayed,
      decayPct,
      profit50,
      manage21,
      gamma7,
      alert10,
      stop15,
      projectedAtExpiry,
      halfLine,
    };
  }

  let state = {
    positions: [],
    selectedId: null,
    r: DEFAULT_RATE,
  };

  function openPositions() {
    return state.positions.filter((p) => !p.closed);
  }

  function renderTable() {
    const tbody = $("r2-positions-body");
    if (!tbody) return;
    const rows = openPositions();
    tbody.innerHTML = "";
    if (!rows.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 14;
      td.className = "algo-muted";
      td.textContent = "No open positions. Add one below.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }

    let totalTheta = 0;
    rows.forEach((pos) => {
      const a = analyzePosition(pos, state.r);
      totalTheta += a.thetaDayPos;
      const tr = document.createElement("tr");
      const flags = [];
      if (a.profit50) flags.push("50% take");
      if (a.manage21) flags.push("≤21 DTE");
      if (a.gamma7) flags.push("<7 DTE γ");
      if (a.alert10) flags.push("10% alert");
      if (a.stop15) flags.push("15% stop");

      tr.innerHTML = `
        <td><strong>${escapeHtml(pos.ticker)}</strong></td>
        <td>${pos.type === "short_call" ? "Short call" : "Short put"}</td>
        <td class="pp-num">${Kfmt(pos.strike)}</td>
        <td>${escapeHtml(pos.expiry)}</td>
        <td class="pp-num">${a.dte}</td>
        <td class="pp-num">${pos.contracts}</td>
        <td class="pp-num">${fmtUsd2(pos.premium)}</td>
        <td class="pp-num">${fmtUsd2(a.optionValue)}</td>
        <td class="pp-num">${fmtUsd2(a.thetaDayPos)}</td>
        <td class="pp-num">${fmtUsd2(a.decayed)} <span class="algo-muted">(${fmtPct(a.decayPct)})</span></td>
        <td class="pp-num">${fmtUsd2(a.liabilityTotal)}</td>
        <td class="pp-num">${fmtUsd2(pos.underlying)}</td>
        <td>${flags.map((f) => `<span class="pp-pill">${f}</span>`).join(" ") || "—"}</td>
        <td class="r2-actions">
          <button type="button" class="pp-btn r2-select" data-id="${pos.id}">Chart</button>
          <button type="button" class="pp-btn r2-edit" data-id="${pos.id}">Edit</button>
          <button type="button" class="pp-btn r2-close" data-id="${pos.id}">Close</button>
        </td>`;
      tbody.appendChild(tr);
    });
    setText("r2-total-theta", fmtUsd2(totalTheta));
    renderChartSelect();
  }

  function Kfmt(n) {
    return Number(n).toLocaleString("en-US", { maximumFractionDigits: 2 });
  }

  function escapeHtml(s) {
    return String(s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function setText(id, t) {
    const el = $(id);
    if (el) el.textContent = t;
  }

  function renderChartSelect() {
    const sel = $("r2-chart-select");
    if (!sel) return;
    const cur = state.selectedId;
    sel.innerHTML = "";
    openPositions().forEach((p) => {
      const opt = document.createElement("option");
      opt.value = p.id;
      opt.textContent = `${p.ticker} ${p.type === "short_call" ? "CC" : "CSP"} ${p.strike}`;
      sel.appendChild(opt);
    });
    if (openPositions().length) {
      state.selectedId = cur && openPositions().some((p) => p.id === cur) ? cur : openPositions()[0].id;
      sel.value = state.selectedId;
      drawChart();
    } else {
      clearChart();
    }
  }

  function clearChart() {
    const svg = $("r2-chart-svg");
    if (svg) svg.innerHTML = "";
    setText("r2-chart-caption", "Add a position to see projected decay.");
  }

  function drawChart() {
    const svg = $("r2-chart-svg");
    const pos = state.positions.find((p) => p.id === state.selectedId);
    if (!svg || !pos) {
      clearChart();
      return;
    }
    const a = analyzePosition(pos, state.r);
    const dte = a.dte;
    const W = 560;
    const H = 220;
    const pad = { l: 48, r: 16, t: 16, b: 36 };
    const sigma = Math.max(Number(pos.iv) || 0.01, 0.01) / 100;
    const S = Number(pos.underlying);
    const K = Number(pos.strike);
    const isCall = pos.type === "short_call";
    const r = state.r;
    const points = [];
    const steps = Math.min(Math.max(dte, 1), 60);
    for (let i = 0; i <= steps; i++) {
      const day = Math.round((dte * i) / steps);
      const T = yearsToExpiry(day);
      const price = blackScholes(S, K, T, r, sigma, isCall).price;
      points.push({ day, price });
    }
    const maxY = Math.max(pos.premium, a.halfLine, ...points.map((p) => p.price)) * 1.1;
    const minY = 0;
    const xScale = (day) => pad.l + ((dte - day) / Math.max(dte, 1)) * (W - pad.l - pad.r);
    const yScale = (v) => pad.t + (1 - (v - minY) / (maxY - minY)) * (H - pad.t - pad.b);
    const path = points.map((p, i) => `${i === 0 ? "M" : "L"}${xScale(p.day).toFixed(1)},${yScale(p.price).toFixed(1)}`).join(" ");
    const halfY = yScale(a.halfLine);
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.innerHTML = `
      <rect class="r2-chart-bg" x="0" y="0" width="${W}" height="${H}" />
      <line x1="${pad.l}" y1="${halfY}" x2="${W - pad.r}" y2="${halfY}" class="r2-chart-half" />
      <text x="${W - pad.r}" y="${halfY - 4}" class="r2-chart-label" text-anchor="end">50% credit</text>
      <path d="${path}" class="r2-chart-line" fill="none" />
      <text x="${pad.l}" y="${H - 8}" class="r2-chart-label">Today</text>
      <text x="${W - pad.r}" y="${H - 8}" class="r2-chart-label" text-anchor="end">Expiry</text>
      <text x="${pad.l}" y="${pad.t + 10}" class="r2-chart-label">Option value (per share)</text>`;
    setText(
      "r2-chart-caption",
      `${pos.ticker}: projected value ${fmtUsd2(points[0].price)} → ${fmtUsd2(points[points.length - 1].price)} by expiry (S=${Kfmt(S)}, IV=${pos.iv}%, r=${(r * 100).toFixed(2)}%).`
    );
  }

  function fillForm(pos) {
    $("r2-ticker").value = pos?.ticker || "";
    $("r2-type").value = pos?.type || "short_put";
    $("r2-strike").value = pos?.strike ?? "";
    $("r2-expiry").value = pos?.expiry || "";
    $("r2-contracts").value = pos?.contracts ?? 1;
    $("r2-premium").value = pos?.premium ?? "";
    $("r2-entry").value = pos?.entryDate || todayMelbourne();
    $("r2-underlying").value = pos?.underlying ?? "";
    $("r2-iv").value = pos?.iv ?? "25";
    $("r2-form").dataset.editId = pos?.id || "";
  }

  function collectForm() {
    return {
      ticker: ($("r2-ticker").value || "").trim().toUpperCase(),
      type: $("r2-type").value,
      strike: Number($("r2-strike").value),
      expiry: $("r2-expiry").value,
      contracts: Math.max(1, Math.floor(Number($("r2-contracts").value) || 1)),
      premium: Number($("r2-premium").value),
      entryDate: $("r2-entry").value || todayMelbourne(),
      underlying: Number($("r2-underlying").value),
      iv: Number($("r2-iv").value),
    };
  }

  function validateForm(f) {
    const errs = [];
    if (!f.ticker) errs.push("Ticker required.");
    if (!Number.isFinite(f.strike) || f.strike <= 0) errs.push("Strike required.");
    if (!f.expiry) errs.push("Expiry required.");
    if (!Number.isFinite(f.premium) || f.premium < 0) errs.push("Premium required.");
    if (!Number.isFinite(f.underlying) || f.underlying <= 0) errs.push("Underlying price required.");
    if (!Number.isFinite(f.iv) || f.iv <= 0) errs.push("IV required.");
    return errs;
  }

  function saveForm(ev) {
    ev.preventDefault();
    const f = collectForm();
    const errs = validateForm(f);
    const errEl = $("r2-form-errors");
    if (errs.length) {
      errEl.textContent = errs.join(" ");
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    const editId = $("r2-form").dataset.editId;
    const now = new Date().toISOString();
    if (editId) {
      state.positions = state.positions.map((p) =>
        p.id === editId
          ? { ...p, ...f, underlyingUpdatedAt: now }
          : p
      );
    } else {
      state.positions.push({
        id: "p" + Date.now(),
        ...f,
        underlyingUpdatedAt: now,
        closed: false,
      });
    }
    writePositions(state.positions);
    $("r2-form").reset();
    delete $("r2-form").dataset.editId;
    $("r2-entry").value = todayMelbourne();
    renderTable();
    renderPortfolioSummary();
  }

  function renderPortfolioSummary() {
    const open = openPositions();
    let decayed = 0;
    let credit = 0;
    let remaining = 0;
    let projected = 0;
    open.forEach((p) => {
      const a = analyzePosition(p, state.r);
      decayed += a.decayed;
      credit += a.creditTotal;
      remaining += a.liabilityTotal;
      projected += a.projectedAtExpiry;
    });
    setText("r2-sum-decayed", fmtUsd(decayed));
    setText("r2-sum-decay-pct", credit > 0 ? fmtPct(decayed / credit) : "—");
    setText("r2-sum-remaining", fmtUsd(remaining));
    setText("r2-sum-projected", fmtUsd(projected));
    setText("r2-calc-date", todayMelbourne());
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify(state.positions, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "theta-positions-" + todayMelbourne() + ".json";
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function exportCsv() {
    const header =
      "ticker,type,strike,expiry,contracts,premium,entry_date,underlying,iv,closed,underlying_updated";
    const lines = state.positions.map((p) =>
      [
        p.ticker,
        p.type,
        p.strike,
        p.expiry,
        p.contracts,
        p.premium,
        p.entryDate,
        p.underlying,
        p.iv,
        p.closed ? "yes" : "no",
        p.underlyingUpdatedAt || "",
      ].join(",")
    );
    const text = header + "\n" + lines.join("\n");
    global.navigator.clipboard?.writeText(text);
    setText("r2-io-status", "CSV copied to clipboard.");
  }

  function bind() {
    state.r = readRate();
    state.positions = readPositions();
    if ($("r2-rate")) $("r2-rate").value = String((state.r * 100).toFixed(2));

    $("r2-rate")?.addEventListener("change", () => {
      const pct = Number($("r2-rate").value);
      state.r = Number.isFinite(pct) ? pct / 100 : DEFAULT_RATE;
      saveRate(state.r);
      renderTable();
      renderPortfolioSummary();
      drawChart();
    });

    $("r2-form")?.addEventListener("submit", saveForm);
    $("r2-entry").value = todayMelbourne();

    $("r2-export-json")?.addEventListener("click", exportJson);
    $("r2-copy-csv")?.addEventListener("click", exportCsv);
    $("r2-import-json")?.addEventListener("change", (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const list = JSON.parse(reader.result);
          if (Array.isArray(list)) {
            state.positions = list;
            writePositions(list);
            renderTable();
            renderPortfolioSummary();
            setText("r2-io-status", "Imported " + list.length + " position(s).");
          }
        } catch {
          setText("r2-io-status", "Import failed.");
        }
      };
      reader.readAsText(file);
      ev.target.value = "";
    });

    $("r2-positions-body")?.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      const id = btn.dataset.id;
      if (btn.classList.contains("r2-close")) {
        state.positions = state.positions.map((p) => (p.id === id ? { ...p, closed: true } : p));
        writePositions(state.positions);
        renderTable();
        renderPortfolioSummary();
      } else if (btn.classList.contains("r2-edit")) {
        const pos = state.positions.find((p) => p.id === id);
        fillForm(pos);
      } else if (btn.classList.contains("r2-select")) {
        state.selectedId = id;
        $("r2-chart-select").value = id;
        drawChart();
      }
    });

    $("r2-chart-select")?.addEventListener("change", () => {
      state.selectedId = $("r2-chart-select").value;
      drawChart();
    });

    renderTable();
    renderPortfolioSummary();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  global.StocksAeroRule2 = {
    blackScholes,
    shortThetaPerDay,
    analyzePosition,
    dteFromToday,
    readPositions,
    DEFAULT_RATE,
  };
})(window);