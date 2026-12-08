/**
 * PT-TV-Aero Rule 1 — 2% risk gate (client-side, paper only).
 */
(function (global) {
  "use strict";

  const ACCOUNT_KEY = "stocksAeroRule1AccountUsd";
  const USER_EDITED_KEY = "stocksAeroRule1UserEdited";
  const DEFAULT_ACCOUNT = 1000000;

  const SAMPLES = {
    pass: {
      id: "pass",
      label: "PASS — TSLA CSP (example)",
      ticker: "TSLA",
      strategy: "csp",
      account: 1000000,
      strike: 400,
      credit: 8,
      contracts: 1,
      autoStop: true,
      accountId: "TradingView Paper (example)",
      emotion: "calm",
      notes: "Example wheel CSP — illustration only.",
    },
    block: {
      id: "block",
      label: "BLOCK — NVDA CSP (example)",
      ticker: "NVDA",
      strategy: "csp",
      account: 1000000,
      strike: 170,
      credit: 3.5,
      contracts: 20,
      autoStop: true,
      accountId: "TradingView Paper (example)",
      emotion: "anxious",
      notes: "Example oversized size — illustration only.",
    },
    cc: {
      id: "cc",
      label: "PASS — NVDA covered call (example)",
      ticker: "NVDA",
      strategy: "cc",
      account: 1000000,
      entry: 175,
      strike: 185,
      credit: 2.5,
      contracts: 2,
      autoStop: true,
      accountId: "TradingView Paper (example)",
      emotion: "confident",
      notes: "Example covered call on assigned shares — illustration only.",
    },
  };

  let loadingSample = false;

  function $(id) {
    return document.getElementById(id);
  }

  function parseNum(raw, fallback) {
    if (raw == null || String(raw).trim() === "") return fallback;
    const n = Number(raw);
    return Number.isFinite(n) ? n : fallback;
  }

  function floor0(n) {
    return Math.max(0, n);
  }

  function fmtUsd(n) {
    if (!Number.isFinite(n)) return "—";
    return n.toLocaleString("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    });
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
    return (n * 100).toFixed(2) + "%";
  }

  function readAccount() {
    try {
      const raw = global.localStorage.getItem(ACCOUNT_KEY);
      const n = raw ? Number(raw) : DEFAULT_ACCOUNT;
      return Number.isFinite(n) && n > 0 ? n : DEFAULT_ACCOUNT;
    } catch {
      return DEFAULT_ACCOUNT;
    }
  }

  function saveAccount(n) {
    try {
      global.localStorage.setItem(ACCOUNT_KEY, String(n));
    } catch {
      /* ignore */
    }
  }

  function csvEscape(val) {
    const s = val == null ? "" : String(val);
    if (/[",\n]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }

  function todayIso() {
    return new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
  }

  function readUserEdited() {
    try {
      return global.localStorage.getItem(USER_EDITED_KEY) === "1";
    } catch {
      return false;
    }
  }

  function markUserEdited() {
    try {
      global.localStorage.setItem(USER_EDITED_KEY, "1");
    } catch {
      /* ignore */
    }
    setSampleBadge(false);
  }

  function clearUserEdited() {
    try {
      global.localStorage.removeItem(USER_EDITED_KEY);
    } catch {
      /* ignore */
    }
  }

  function setSampleBadge(show) {
    const el = $("r1-sample-badge");
    if (el) el.hidden = !show;
  }

  function sampleToInputs(s) {
    const basis = s.strategy === "cc" ? s.entry : s.strike;
    const stop = s.autoStop ? basis * 0.85 : s.stop;
    return {
      strategy: s.strategy,
      strike: s.strike,
      credit: s.credit,
      contracts: s.contracts,
      account: s.account,
      entry: s.entry,
      stop,
      ticker: s.ticker,
      expiry: s.expiry || "",
      emotion: s.emotion || "",
      notes: s.notes || "",
      accountId: s.accountId || "",
      currentPrice: NaN,
      delta: "",
      theta: "",
      iv: "",
      autoStop: s.autoStop !== false,
    };
  }

  function applySampleToForm(sample) {
    loadingSample = true;
    $("r1-strategy").value = sample.strategy;
    $("r1-ticker").value = sample.ticker;
    $("r1-account").value = String(sample.account);
    saveAccount(sample.account);
    $("r1-strike").value = String(sample.strike);
    $("r1-credit").value = String(sample.credit);
    $("r1-contracts").value = String(sample.contracts);
    $("r1-auto-stop").checked = sample.autoStop !== false;
    if ($("r1-entry")) $("r1-entry").value = sample.entry != null ? String(sample.entry) : "";
    $("r1-account-id").value = sample.accountId || "";
    $("r1-emotion").value = sample.emotion || "";
    $("r1-notes").value = sample.notes || "";
    loadingSample = false;
    render();
  }

  function clearForm() {
    loadingSample = true;
    $("r1-form")?.reset();
    $("r1-account").value = String(readAccount());
    $("r1-contracts").value = "1";
    $("r1-auto-stop").checked = true;
    loadingSample = false;
    markUserEdited();
    render();
  }

  function renderSampleTable() {
    const body = $("r1-sample-scenarios-body");
    if (!body) return;
    body.innerHTML = "";
    Object.values(SAMPLES).forEach((s) => {
      const i = sampleToInputs(s);
      const errs = validate(i);
      if (errs.length) return;
      const c = compute(i);
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td>${escapeHtml(s.label)}</td>
        <td class="pp-num">${fmtUsd(c.totalRisk)}</td>
        <td class="pp-num">${fmtPct(c.riskPct)}</td>
        <td class="pp-num">${c.maxContracts}</td>
        <td><span class="pp-pill ${c.pass ? "pp-pill-bull" : "pp-pill-fired"}">${c.pass ? "PASS" : "BLOCK"}</span></td>
        <td><button type="button" class="pp-btn r1-load-sample" data-sample="${s.id}">Load</button></td>`;
      body.appendChild(tr);
    });
  }

  function escapeHtml(t) {
    return String(t)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;");
  }

  function collectInputs() {
    const strategy = $("r1-strategy")?.value || "csp";
    const strike = parseNum($("r1-strike")?.value, NaN);
    const credit = parseNum($("r1-credit")?.value, NaN);
    const contracts = Math.floor(parseNum($("r1-contracts")?.value, NaN));
    const account = parseNum($("r1-account")?.value, NaN);
    const entry = parseNum($("r1-entry")?.value, NaN);
    const autoStop = $("r1-auto-stop")?.checked !== false;
    let stop = parseNum($("r1-stop")?.value, NaN);
    const ticker = ($("r1-ticker")?.value || "").trim().toUpperCase();
    const expiry = ($("r1-expiry")?.value || "").trim();
    const emotion = ($("r1-emotion")?.value || "").trim();
    const notes = ($("r1-notes")?.value || "").trim();
    const accountId = ($("r1-account-id")?.value || "").trim();
    const currentPrice = parseNum($("r1-current")?.value, NaN);
    const delta = ($("r1-delta")?.value || "").trim();
    const theta = ($("r1-theta")?.value || "").trim();
    const iv = ($("r1-iv")?.value || "").trim();

    const basis = strategy === "cc" ? entry : strike;
    if (autoStop && Number.isFinite(basis) && basis > 0) {
      stop = basis * 0.85;
      if ($("r1-stop")) $("r1-stop").value = stop.toFixed(2);
    }

    return {
      strategy,
      strike,
      credit,
      contracts,
      account,
      entry,
      stop,
      ticker,
      expiry,
      emotion,
      notes,
      accountId,
      currentPrice,
      delta,
      theta,
      iv,
      autoStop,
    };
  }

  function validate(i) {
    const errors = [];
    if (!i.ticker) errors.push("Enter a ticker symbol.");
    if (!Number.isFinite(i.account) || i.account <= 0) errors.push("Account size must be a positive USD amount.");
    if (!Number.isFinite(i.strike) || i.strike <= 0) errors.push("Strike must be greater than zero.");
    if (!Number.isFinite(i.credit) || i.credit < 0) errors.push("Credit per share cannot be negative.");
    if (!Number.isFinite(i.contracts) || i.contracts < 1) errors.push("Contracts must be at least 1.");
    if (!Number.isFinite(i.stop) || i.stop < 0) errors.push("Stop level must be zero or higher.");
    if (i.strategy === "cc") {
      if (!Number.isFinite(i.entry) || i.entry <= 0) errors.push("Covered call requires a cost basis / entry price.");
    }
    if (i.credit >= i.strike && i.strategy === "csp") {
      errors.push("Credit per share should be less than strike for a cash-secured put.");
    }
    const riskBasis = i.strategy === "cc" ? i.entry : i.strike;
    if (Number.isFinite(i.stop) && Number.isFinite(riskBasis) && i.stop >= riskBasis) {
      errors.push("Stop should be below strike (or entry for covered calls) so risk can be measured.");
    }
    return errors;
  }

  function compute(i) {
    const riskBasis = i.strategy === "cc" ? i.entry : i.strike;
    const riskPerShare = floor0(riskBasis - i.stop - i.credit);
    const riskPerContract = riskPerShare * 100;
    const totalRisk = riskPerContract * i.contracts;
    const budget = i.account * 0.02;
    const riskPct = totalRisk / i.account;
    const maxContracts =
      riskPerContract > 0 ? Math.floor(budget / riskPerContract) : i.contracts > 0 ? 0 : 0;
    const collateral =
      i.strategy === "csp" ? i.strike * 100 * i.contracts : i.entry * 100 * i.contracts;
    const alert10 = i.strike * 0.9;
    const stop15 = i.strike * 0.85;
    const profit50 = i.credit * 0.5;
    const pass = totalRisk <= budget;
    return {
      riskPerContract,
      totalRisk,
      budget,
      riskPct,
      maxContracts,
      collateral,
      alert10,
      stop15,
      profit50,
      pass,
      riskPerShare,
    };
  }

  function setText(id, text) {
    const el = $(id);
    if (el) el.textContent = text;
  }

  function render() {
    const i = collectInputs();
    const errBox = $("r1-errors");
    const verdict = $("r1-verdict");
    const verdictDetail = $("r1-verdict-detail");
    const approve = $("r1-approved-badge");

    if ($("r1-account") && document.activeElement !== $("r1-account")) {
      /* only sync from storage on load; user edits persist via input handler */
    }

    const entryWrap = $("r1-entry-wrap");
    if (entryWrap) entryWrap.hidden = i.strategy !== "cc";

    const stopInput = $("r1-stop");
    if (stopInput) stopInput.readOnly = i.autoStop;

    const errors = validate(i);
    if (errBox) {
      errBox.innerHTML = "";
      if (errors.length) {
        errors.forEach((msg) => {
          const p = document.createElement("p");
          p.textContent = msg;
          errBox.appendChild(p);
        });
        errBox.hidden = false;
      } else {
        errBox.hidden = true;
      }
    }

    if (errors.length) {
      if (verdict) {
        verdict.hidden = true;
        verdict.className = "r1-verdict";
      }
      if (approve) approve.hidden = true;
      return;
    }

    const c = compute(i);
    setText("r1-out-risk-contract", fmtUsd(c.riskPerContract));
    setText("r1-out-total-risk", fmtUsd(c.totalRisk));
    setText("r1-out-risk-pct", fmtPct(c.riskPct));
    setText("r1-out-budget", fmtUsd(c.budget));
    setText("r1-out-max-contracts", String(c.maxContracts));
    setText("r1-out-collateral", fmtUsd(c.collateral));
    setText("r1-out-alert10", fmtUsd2(c.alert10));
    setText("r1-out-stop15", fmtUsd2(c.stop15));
    setText("r1-out-profit50", fmtUsd2(c.profit50));
    setText("r1-out-stop-used", fmtUsd2(i.stop));

    if (verdict && verdictDetail) {
      verdict.hidden = false;
      verdict.className = c.pass ? "r1-verdict r1-verdict-pass" : "r1-verdict r1-verdict-block";
      verdict.textContent = c.pass ? "PASS" : "BLOCK";
      if (c.pass) {
        verdictDetail.textContent =
          "Total risk " +
          fmtUsd(c.totalRisk) +
          " is within the 2% budget of " +
          fmtUsd(c.budget) +
          " (" +
          fmtPct(c.riskPct) +
          " of account).";
      } else {
        verdictDetail.textContent =
          "Total risk " +
          fmtUsd(c.totalRisk) +
          " exceeds the 2% budget of " +
          fmtUsd(c.budget) +
          ". At this strike and stop, at most " +
          c.maxContracts +
          " contract(s) would pass.";
      }
    }

    updateApproval(c.pass);
  }

  function updateApproval(pass) {
    const approve = $("r1-approved-badge");
    if (!approve) return;
    const checks = [
      $("r1-chk-paper"),
      $("r1-chk-two"),
      $("r1-chk-holiday"),
      $("r1-chk-journal"),
    ];
    const allChecked = checks.every((el) => el && el.checked);
    const twoOk = pass && $("r1-chk-two")?.checked;
    approve.hidden = !(allChecked && pass && twoOk);
  }

  function buildJournalCsv(i, c) {
    const action = i.strategy === "cc" ? "sell_covered_call" : "sell_cash_secured_put";
    const cols = [
      todayIso(),
      i.accountId,
      i.ticker,
      action,
      i.strike,
      i.expiry,
      i.contracts,
      i.credit,
      c.collateral.toFixed(2),
      c.totalRisk.toFixed(2),
      i.delta,
      i.theta,
      i.iv,
      "",
      "",
      i.emotion,
      i.notes,
    ];
    return cols.map(csvEscape).join(",");
  }

  function bind() {
    const form = $("r1-form");
    const account = $("r1-account");
    if (account) {
      account.value = String(readAccount());
      account.addEventListener("change", () => {
        const n = parseNum(account.value, DEFAULT_ACCOUNT);
        if (n > 0) saveAccount(n);
        render();
      });
      account.addEventListener("input", render);
    }

    form?.addEventListener("input", (ev) => {
      if (!loadingSample) markUserEdited();
      render();
    });
    form?.addEventListener("change", (ev) => {
      if (!loadingSample) markUserEdited();
      render();
    });

    $("r1-auto-stop")?.addEventListener("change", render);

    ["r1-chk-paper", "r1-chk-two", "r1-chk-holiday", "r1-chk-journal"].forEach((id) => {
      $(id)?.addEventListener("change", () => {
        const i = collectInputs();
        const errors = validate(i);
        const pass = !errors.length && compute(i).pass;
        updateApproval(pass);
      });
    });

    $("r1-load-pass")?.addEventListener("click", () => {
      applySampleToForm(SAMPLES.pass);
      setSampleBadge(true);
    });
    $("r1-load-block")?.addEventListener("click", () => {
      applySampleToForm(SAMPLES.block);
      setSampleBadge(true);
    });
    $("r1-load-cc")?.addEventListener("click", () => {
      applySampleToForm(SAMPLES.cc);
      setSampleBadge(true);
    });
    $("r1-clear")?.addEventListener("click", () => clearForm());

    $("r1-sample-scenarios-body")?.addEventListener("click", (ev) => {
      const btn = ev.target.closest(".r1-load-sample");
      if (!btn) return;
      const id = btn.dataset.sample;
      if (SAMPLES[id]) {
        applySampleToForm(SAMPLES[id]);
        setSampleBadge(true);
      }
    });

    $("r1-copy-journal")?.addEventListener("click", async () => {
      const i = collectInputs();
      const errors = validate(i);
      if (errors.length) return;
      const c = compute(i);
      const header =
        "date,account_id,ticker,action,strike,expiry,contracts,premium,collateral,max_risk,delta,theta,iv,outcome,pnl,emotion,notes";
      const line = buildJournalCsv(i, c);
      const text = header + "\n" + line;
      const status = $("r1-copy-status");
      try {
        await global.navigator.clipboard.writeText(text);
        if (status) status.textContent = "Journal line copied to clipboard.";
        const journalChk = $("r1-chk-journal");
        if (journalChk) journalChk.checked = true;
        updateApproval(c.pass);
      } catch {
        if (status) status.textContent = "Could not copy — select and copy manually from the preview.";
        const prev = $("r1-journal-preview");
        if (prev) {
          prev.hidden = false;
          prev.textContent = text;
        }
      }
    });

    renderSampleTable();
    if (!readUserEdited()) {
      applySampleToForm(SAMPLES.pass);
      setSampleBadge(true);
    } else {
      render();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", bind);
  } else {
    bind();
  }

  global.StocksAeroRule1 = { SAMPLES, sampleToInputs, validate, compute, clearUserEdited };
})(window);