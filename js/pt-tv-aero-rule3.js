/**
 * PT-TV-Aero Rule 3 — trade journal (localStorage, paper only).
 */
(function (global) {
  "use strict";

  const JOURNAL_KEY = "stocksAeroRule3Journal";
  const ACCOUNT_KEY = "stocksAeroRule1AccountUsd";
  const CSV_HEADER =
    "date,account_id,ticker,action,strike,expiry,contracts,premium,collateral,max_risk,delta,theta,iv,outcome,pnl,emotion,notes";

  const EMOTIONS = [
    "calm",
    "confident",
    "anxious",
    "fearful",
    "greedy",
    "FOMO",
    "revenge",
    "bored",
    "impatient",
  ];

  const ACTIONS = [
    { v: "sell_put", l: "Sell put (CSP)" },
    { v: "sell_call", l: "Sell call (covered)" },
    { v: "buy_close", l: "Buy to close" },
    { v: "assigned", l: "Assigned" },
    { v: "called_away", l: "Called away" },
    { v: "expired", l: "Expired worthless" },
  ];

  const OUTCOMES = [
    "open",
    "closed_50",
    "expired worthless",
    "assigned",
    "called away",
    "stopped out",
    "other",
  ];

  function $(id) {
    return document.getElementById(id);
  }

  function readAccount() {
    try {
      const n = Number(global.localStorage.getItem(ACCOUNT_KEY));
      return Number.isFinite(n) && n > 0 ? n : 1000000;
    } catch {
      return 1000000;
    }
  }

  function readJournal() {
    try {
      const raw = global.localStorage.getItem(JOURNAL_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function writeJournal(list) {
    try {
      global.localStorage.setItem(JOURNAL_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function todayMelbourne() {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
  }

  function fmtUsd(n) {
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
  }

  function emotionLabel(name, intensity) {
    const i = Number(intensity);
    if (!name) return "";
    return Number.isFinite(i) && i >= 1 ? `${name} (${i})` : name;
  }

  function parseEmotionField(s) {
    const m = String(s || "").match(/^(.+?)\s*\((\d)\)\s*$/);
    if (m) return { name: m[1].trim(), intensity: Number(m[2]) };
    return { name: String(s || "").trim(), intensity: null };
  }

  function csvEscape(val) {
    const s = val == null ? "" : String(val);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function rowToCsv(r) {
    return [
      r.date,
      r.account_id,
      r.ticker,
      r.action,
      r.strike,
      r.expiry,
      r.contracts,
      r.premium,
      r.collateral,
      r.max_risk,
      r.delta,
      r.theta,
      r.iv,
      r.outcome,
      r.pnl,
      r.emotion,
      r.notes,
    ]
      .map(csvEscape)
      .join(",");
  }

  function prefillMaxRisk(strike, credit, contracts) {
    const K = Number(strike);
    const c = Number(credit) || 0;
    const n = Math.max(1, Math.floor(Number(contracts) || 1));
    if (!Number.isFinite(K) || K <= 0) return "";
    const stop = K * 0.85;
    const per = Math.max(0, K - stop - c) * 100;
    return String(Math.round(per * n));
  }

  function breaksTwoPct(maxRisk) {
    const budget = readAccount() * 0.02;
    const r = Number(maxRisk);
    return Number.isFinite(r) && r > budget;
  }

  let state = { rows: [], editId: null, filter: { ticker: "", outcome: "", emotion: "" } };

  function populateSelects() {
    const emS = [$("r3-emotion-entry"), $("r3-emotion-exit"), $("r3-filter-emotion")];
    emS.forEach((sel) => {
      if (!sel) return;
      const keep = sel.querySelector('option[value=""]') || sel.firstChild;
      if (sel.id === "r3-filter-emotion") {
        sel.innerHTML = '<option value="">All emotions</option>';
        EMOTIONS.forEach((e) => {
          const o = document.createElement("option");
          o.value = e;
          o.textContent = e;
          sel.appendChild(o);
        });
      } else if (sel.options.length <= 1) {
        sel.innerHTML = '<option value="">—</option>';
        EMOTIONS.forEach((e) => {
          const o = document.createElement("option");
          o.value = e;
          o.textContent = e;
          sel.appendChild(o);
        });
      }
    });
    const act = $("r3-action");
    if (act && act.options.length <= 1) {
      act.innerHTML = "";
      ACTIONS.forEach((a) => {
        const o = document.createElement("option");
        o.value = a.v;
        o.textContent = a.l;
        act.appendChild(o);
      });
    }
    const out = $("r3-outcome");
    if (out && out.options.length <= 1) {
      out.innerHTML = "";
      OUTCOMES.forEach((o) => {
        const opt = document.createElement("option");
        opt.value = o;
        opt.textContent = o;
        out.appendChild(opt);
      });
    }
  }

  function filteredRows() {
    return state.rows.filter((r) => {
      if (state.filter.ticker && r.ticker !== state.filter.ticker) return false;
      if (state.filter.outcome && r.outcome !== state.filter.outcome) return false;
      if (state.filter.emotion) {
        const e = parseEmotionField(r.emotion).name;
        if (e !== state.filter.emotion) return false;
      }
      return true;
    });
  }

  function renderTable() {
    const tbody = $("r3-journal-body");
    if (!tbody) return;
    const rows = filteredRows();
    tbody.innerHTML = "";
    if (!rows.length) {
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      td.colSpan = 12;
      td.className = "algo-muted";
      td.textContent = "No trades logged yet.";
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }
    rows
      .slice()
      .sort((a, b) => (b.date || "").localeCompare(a.date || ""))
      .forEach((r) => {
        const warn = breaksTwoPct(r.max_risk);
        const tr = document.createElement("tr");
        if (warn) tr.classList.add("r3-row-warn");
        tr.innerHTML = `
          <td>${esc(r.date)}</td>
          <td><strong>${esc(r.ticker)}</strong></td>
          <td>${esc(r.action)}</td>
          <td class="pp-num">${esc(r.strike)}</td>
          <td>${esc(r.expiry)}</td>
          <td class="pp-num">${esc(r.contracts)}</td>
          <td class="pp-num">${esc(r.premium)}</td>
          <td class="pp-num">${esc(r.max_risk)}${warn ? ' <span class="pp-pill pp-pill-fired">2%</span>' : ""}</td>
          <td>${esc(r.outcome)}</td>
          <td class="pp-num">${esc(r.pnl)}</td>
          <td>${esc(r.emotion)}</td>
          <td class="r2-actions">
            <button type="button" class="pp-btn r3-edit" data-id="${r.id}">Edit</button>
            <button type="button" class="pp-btn r3-del" data-id="${r.id}">Delete</button>
          </td>`;
        tbody.appendChild(tr);
      });
    renderStats();
    renderTickerFilter();
  }

  function esc(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;");
  }

  function renderTickerFilter() {
    const sel = $("r3-filter-ticker");
    if (!sel) return;
    const cur = state.filter.ticker;
    const tickers = [...new Set(state.rows.map((r) => r.ticker).filter(Boolean))].sort();
    sel.innerHTML = '<option value="">All tickers</option>';
    tickers.forEach((t) => {
      const o = document.createElement("option");
      o.value = t;
      o.textContent = t;
      sel.appendChild(o);
    });
    sel.value = cur;
  }

  function renderStats() {
    const rows = state.rows;
    const n = rows.length;
    const pnls = rows.map((r) => Number(r.pnl)).filter((x) => Number.isFinite(x));
    const wins = pnls.filter((x) => x > 0).length;
    const totalPnl = pnls.reduce((a, b) => a + b, 0);
    let premium = 0;
    rows.forEach((r) => {
      if (/sell/i.test(r.action) || r.action === "sell_put" || r.action === "sell_call") {
        premium += (Number(r.premium) || 0) * (Number(r.contracts) || 0) * 100;
      }
    });
    const breaks = rows.filter((r) => breaksTwoPct(r.max_risk)).length;
    setText("r3-stat-trades", String(n));
    setText("r3-stat-winrate", n && pnls.length ? ((wins / pnls.length) * 100).toFixed(1) + "%" : "—");
    setText("r3-stat-premium", fmtUsd(premium));
    setText("r3-stat-pnl", fmtUsd(totalPnl));
    setText("r3-stat-breaks", String(breaks));

    const byEmo = {};
    rows.forEach((r) => {
      const p = Number(r.pnl);
      if (!Number.isFinite(p)) return;
      const em = parseEmotionField(r.emotion).name || "unknown";
      if (!byEmo[em]) byEmo[em] = { sum: 0, n: 0 };
      byEmo[em].sum += p;
      byEmo[em].n += 1;
    });
    const statsBody = $("r3-emotion-stats");
    if (statsBody) {
      statsBody.innerHTML = "";
      Object.keys(byEmo)
        .sort()
        .forEach((em) => {
          const avg = byEmo[em].sum / byEmo[em].n;
          const tr = document.createElement("tr");
          tr.innerHTML = `<td>${esc(em)}</td><td class="pp-num">${byEmo[em].n}</td><td class="pp-num">${fmtUsd(avg)}</td>`;
          statsBody.appendChild(tr);
          const bar = $("r3-emotion-bars");
          if (bar) {
            /* bars updated below */
          }
        });
    }
    renderEmotionBars(byEmo);
  }

  function renderEmotionBars(byEmo) {
    const bar = $("r3-emotion-bars");
    if (!bar) return;
    bar.innerHTML = "";
    const entries = Object.entries(byEmo);
    if (!entries.length) {
      bar.textContent = "No closed P&L by emotion yet.";
      return;
    }
    const maxAbs = Math.max(...entries.map(([, v]) => Math.abs(v.sum / v.n)), 1);
    entries.forEach(([em, v]) => {
      const avg = v.sum / v.n;
      const wrap = document.createElement("div");
      wrap.className = "r3-bar-row";
      const pct = Math.min(100, (Math.abs(avg) / maxAbs) * 100);
      wrap.innerHTML = `<span class="r3-bar-label">${esc(em)}</span><div class="r3-bar-track"><div class="r3-bar-fill ${avg >= 0 ? "pos" : "neg"}" style="width:${pct.toFixed(0)}%"></div></div><span class="r3-bar-val tabular-nums">${fmtUsd(avg)}</span>`;
      bar.appendChild(wrap);
    });
  }

  function setText(id, t) {
    const el = $(id);
    if (el) el.textContent = t;
  }

  function collectForm() {
    const entryEm = $("r3-emotion-entry")?.value || "";
    const exitEm = $("r3-emotion-exit")?.value || "";
    const entryInt = $("r3-intensity-entry")?.value;
    const exitInt = $("r3-intensity-exit")?.value;
    let notes = ($("r3-notes")?.value || "").trim();
    if (exitEm) {
      const exitLabel = emotionLabel(exitEm, exitInt);
      notes = notes ? notes + " | Exit emotion: " + exitLabel : "Exit emotion: " + exitLabel;
    }
    return {
      date: $("r3-date")?.value || todayMelbourne(),
      account_id: ($("r3-account-id")?.value || "TradingView Paper").trim(),
      ticker: ($("r3-ticker")?.value || "").trim().toUpperCase(),
      action: $("r3-action")?.value || "",
      strike: $("r3-strike")?.value,
      expiry: $("r3-expiry")?.value || "",
      contracts: $("r3-contracts")?.value || "1",
      premium: $("r3-premium")?.value,
      collateral: $("r3-collateral")?.value || "",
      max_risk: $("r3-max-risk")?.value || "",
      delta: $("r3-delta")?.value || "",
      theta: $("r3-theta")?.value || "",
      iv: $("r3-iv")?.value || "",
      outcome: $("r3-outcome")?.value || "",
      pnl: $("r3-pnl")?.value || "",
      emotion: emotionLabel(entryEm, entryInt),
      notes,
      emotionEntry: entryEm,
      emotionExit: exitEm,
    };
  }

  function validateForm(f) {
    const errs = [];
    if (!f.date) errs.push("Date required.");
    if (!f.ticker) errs.push("Ticker required.");
    if (!f.strike) errs.push("Strike required.");
    if (f.premium === "" || f.premium == null) errs.push("Premium required.");
    if (!f.outcome) errs.push("Outcome required.");
    if (!f.emotionEntry) errs.push("Emotion at entry required.");
    return errs;
  }

  function fillForm(r) {
    $("r3-date").value = r?.date || todayMelbourne();
    $("r3-account-id").value = r?.account_id || "TradingView Paper";
    $("r3-ticker").value = r?.ticker || "";
    $("r3-action").value = r?.action || "sell_put";
    $("r3-strike").value = r?.strike ?? "";
    $("r3-expiry").value = r?.expiry || "";
    $("r3-contracts").value = r?.contracts ?? 1;
    $("r3-premium").value = r?.premium ?? "";
    $("r3-collateral").value = r?.collateral ?? "";
    $("r3-max-risk").value = r?.max_risk ?? "";
    $("r3-delta").value = r?.delta ?? "";
    $("r3-theta").value = r?.theta ?? "";
    $("r3-iv").value = r?.iv ?? "";
    $("r3-outcome").value = r?.outcome || "open";
    $("r3-pnl").value = r?.pnl ?? "";
    const parsed = parseEmotionField(r?.emotion);
    $("r3-emotion-entry").value = r?.emotionEntry || parsed.name || "";
    $("r3-intensity-entry").value = parsed.intensity || "";
    $("r3-emotion-exit").value = r?.emotionExit || "";
    $("r3-intensity-exit").value = "";
    $("r3-notes").value = (r?.notes || "").replace(/\s*\|\s*Exit emotion:.*$/, "").trim();
    state.editId = r?.id || null;
  }

  function saveTrade(ev) {
    ev.preventDefault();
    const f = collectForm();
    const errs = validateForm(f);
    const errEl = $("r3-form-errors");
    if (errs.length) {
      errEl.textContent = errs.join(" ");
      errEl.hidden = false;
      return;
    }
    errEl.hidden = true;
    const row = { ...f, id: state.editId || "j" + Date.now() };
    delete row.emotionEntry;
    delete row.emotionExit;
    if (state.editId) {
      state.rows = state.rows.map((r) => (r.id === state.editId ? { ...r, ...row } : r));
    } else {
      state.rows.push(row);
    }
    writeJournal(state.rows);
    state.editId = null;
    $("r3-form").reset();
    $("r3-date").value = todayMelbourne();
    $("r3-account-id").value = "TradingView Paper";
    renderTable();
  }

  function parseCsvLine(line) {
    const parts = [];
    let cur = "";
    let q = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (q) {
        if (ch === '"' && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else if (ch === '"') q = false;
        else cur += ch;
      } else if (ch === '"') q = true;
      else if (ch === ",") {
        parts.push(cur);
        cur = "";
      } else cur += ch;
    }
    parts.push(cur);
    return parts;
  }

  function importFromCsvText(text) {
    const lines = text.trim().split(/\n/).filter(Boolean);
    if (!lines.length) return 0;
    const hdr = lines[0].toLowerCase().replace(/\s/g, "");
    const start = hdr.startsWith("date,account") ? 1 : 0;
    const imported = [];
    for (let i = start; i < lines.length; i++) {
      const p = parseCsvLine(lines[i]);
      if (p.length < 10) continue;
      imported.push({
        id: "j" + Date.now() + i,
        date: p[0],
        account_id: p[1],
        ticker: (p[2] || "").toUpperCase(),
        action: p[3],
        strike: p[4],
        expiry: p[5],
        contracts: p[6],
        premium: p[7],
        collateral: p[8],
        max_risk: p[9],
        delta: p[10] || "",
        theta: p[11] || "",
        iv: p[12] || "",
        outcome: p[13] || "open",
        pnl: p[14] || "",
        emotion: p[15] || "",
        notes: p[16] || "",
      });
    }
    state.rows = state.rows.concat(imported);
    writeJournal(state.rows);
    return imported.length;
  }

  function exportCsv() {
    const lines = [CSV_HEADER].concat(state.rows.map(rowToCsv));
    const text = lines.join("\n");
    global.navigator.clipboard?.writeText(text);
    setText("r3-io-status", "CSV copied (" + state.rows.length + " rows).");
  }

  function bind() {
    populateSelects();
    state.rows = readJournal();
    $("r3-date").value = todayMelbourne();
    $("r3-account-id").value = "TradingView Paper";
    setText("r3-account-budget", fmtUsd(readAccount() * 0.02));

    $("r3-form")?.addEventListener("submit", saveTrade);
    $("r3-form")?.addEventListener("input", (ev) => {
      if (["r3-strike", "r3-premium", "r3-contracts"].includes(ev.target.id)) {
        const mr = prefillMaxRisk($("r3-strike").value, $("r3-premium").value, $("r3-contracts").value);
        if (mr && !$("r3-max-risk").dataset.touched) $("r3-max-risk").value = mr;
      }
    });
    $("r3-max-risk")?.addEventListener("input", () => {
      $("r3-max-risk").dataset.touched = "1";
    });

    $("r3-export-csv")?.addEventListener("click", exportCsv);
    $("r3-import-json")?.addEventListener("change", (ev) => {
      const file = ev.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const list = JSON.parse(reader.result);
          if (Array.isArray(list)) {
            state.rows = list;
            writeJournal(list);
            renderTable();
            setText("r3-io-status", "Imported JSON.");
          }
        } catch {
          setText("r3-io-status", "JSON import failed.");
        }
      };
      reader.readAsText(file);
      ev.target.value = "";
    });
    $("r3-paste-import")?.addEventListener("click", () => {
      const text = $("r3-paste-area")?.value || "";
      const n = importFromCsvText(text);
      setText("r3-io-status", n ? `Imported ${n} row(s) from paste.` : "Nothing imported.");
      renderTable();
    });

    $("r3-filter-ticker")?.addEventListener("change", (e) => {
      state.filter.ticker = e.target.value;
      renderTable();
    });
    $("r3-filter-outcome")?.addEventListener("change", (e) => {
      state.filter.outcome = e.target.value;
      renderTable();
    });
    $("r3-filter-emotion")?.addEventListener("change", (e) => {
      state.filter.emotion = e.target.value;
      renderTable();
    });

    $("r3-journal-body")?.addEventListener("click", (ev) => {
      const btn = ev.target.closest("button");
      if (!btn) return;
      const id = btn.dataset.id;
      const row = state.rows.find((r) => r.id === id);
      if (btn.classList.contains("r3-edit")) fillForm(row);
      if (btn.classList.contains("r3-del")) {
        if (!global.confirm("Delete this journal entry?")) return;
        state.rows = state.rows.filter((r) => r.id !== id);
        writeJournal(state.rows);
        renderTable();
      }
    });

    renderTable();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  global.StocksAeroRule3 = {
    CSV_HEADER,
    readJournal,
    rowToCsv,
    breaksTwoPct,
    importFromCsvText,
    prefillMaxRisk,
  };
})(window);