/**
 * Shared behaviour for /MoomooPaper/, /TradingViewPaper/ and /BeginnerStockLearner/.
 * - Version badge + version history from ../data/versions.json
 * - Moomoo / TradingView paper dashboards from ../data/moomoo-paper.json and ../data/tradingview-paper.json
 * - Daily candle journal from ../data/candle-journal.json (Beginner page)
 * - Personal notes saved in this browser's localStorage (Beginner page)
 * Read-only data: pages never write to the JSON files.
 */
(function (global) {
  "use strict";

  const NOTES_KEY = "stocksAeroBeginnerNotes";

  function fmtDate(iso) {
    if (!iso) return "";
    const [y, m, d] = iso.split("-").map(Number);
    if (!y || !m || !d) return iso;
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-AU", {
      weekday: "short",
      day: "numeric",
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  const DATA_UNAVAILABLE_MSG =
    "Data unavailable — could not load this section. The daily refresh may not have run yet, or the JSON file is missing.";

  function showUnavailable(mount, fileLabel) {
    if (!mount) return;
    const msg = DATA_UNAVAILABLE_MSG + (fileLabel ? " (" + fileLabel + ")" : "");
    const tag = mount.tagName.toLowerCase();
    mount.innerHTML = "";
    if (tag === "tbody") {
      const tr = document.createElement("tr");
      const td = el("td", "pp-data-unavailable", msg);
      td.colSpan = 12;
      td.setAttribute("role", "status");
      tr.appendChild(td);
      mount.appendChild(tr);
    } else if (tag === "ol" || tag === "ul") {
      const li = el("li", "pp-data-unavailable", msg);
      li.setAttribute("role", "status");
      mount.appendChild(li);
    } else {
      const p = el("p", "pp-data-unavailable", msg);
      p.setAttribute("role", "status");
      mount.appendChild(p);
    }
  }

  function setPageMeta(meta, failed) {
    const asOf = document.getElementById("pp-data-as-of");
    const asOfCtx = document.getElementById("pp-data-as-of-context");
    const refreshed = document.getElementById("pp-last-refreshed");
    if (failed) {
      if (asOf) asOf.textContent = "Data unavailable";
      if (asOfCtx) asOfCtx.textContent = "";
      if (refreshed) refreshed.textContent = "Last refreshed: data unavailable";
      return;
    }
    if (!meta) return;
    if (asOf) asOf.textContent = meta.as_of_display || "—";
    if (asOfCtx) asOfCtx.textContent = meta.as_of_context ? " " + meta.as_of_context : "";
    if (refreshed) {
      const when = meta.last_refreshed_display || meta.last_refreshed_iso || "—";
      refreshed.textContent = "Last refreshed: " + when;
    }
  }

  function tdNum(text) {
    return el("td", "pp-num", text);
  }

  function proposalStatusPill(status) {
    const span = document.createElement("span");
    if (status === "proposed") {
      span.className = "pp-pill pp-pill-proposed";
      span.textContent = "Proposed";
    } else if (status === "filled" || status === "active") {
      span.className = "pp-pill pp-pill-waiting";
      span.textContent = status;
    } else {
      span.className = "pp-pill";
      span.textContent = status || "Unknown";
    }
    return span;
  }

  function alertStatusPill(status) {
    const span = document.createElement("span");
    if (status === "active_fired") {
      span.className = "pp-pill pp-pill-fired";
      span.textContent = "Active · fired";
    } else {
      span.className = "pp-pill pp-pill-waiting";
      span.textContent = "Active · not fired";
    }
    return span;
  }

  function renderMoomooAccountRow(acct) {
    const tr = document.createElement("tr");
    const td0 = document.createElement("td");
    const label = el("strong", null, acct.label);
    td0.appendChild(label);
    if (acct.account_id) {
      td0.appendChild(document.createElement("br"));
      const code = document.createElement("code");
      code.textContent = acct.account_id;
      td0.appendChild(code);
    }
    if (acct.description) {
      td0.appendChild(document.createElement("br"));
      td0.appendChild(document.createTextNode(acct.description));
    }
    tr.appendChild(td0);
    tr.appendChild(tdNum(acct.cash_total_assets));
    tr.appendChild(tdNum(acct.max_buying_power));
    tr.appendChild(el("td", null, acct.positions));
    tr.appendChild(el("td", null, acct.orders));
    tr.appendChild(el("td", null, acct.checked_display));
    return tr;
  }

  function renderMoomooPaper(data) {
    const accountsBody = document.getElementById("pp-moomoo-accounts");
    const accountsSource = document.getElementById("pp-moomoo-accounts-source");
    const sim = data.sim_accounts || {};
    if (accountsBody) {
      accountsBody.innerHTML = "";
      (sim.accounts || []).forEach((a) => accountsBody.appendChild(renderMoomooAccountRow(a)));
    }
    if (accountsSource && sim.source) {
      accountsSource.textContent = "Source: " + sim.source;
    }

    const puts = data.put_proposals || {};
    const statusMount = document.getElementById("pp-put-status-mount");
    if (statusMount) {
      statusMount.innerHTML = "";
      const callout = el("p", "algo-callout algo-callout--confirm");
      const strong = el("strong", null, puts.status_headline || "");
      callout.appendChild(strong);
      if (puts.status_detail) {
        callout.appendChild(document.createTextNode(" " + puts.status_detail));
      }
      statusMount.appendChild(callout);
    }
    const marketCtx = document.getElementById("pp-put-market-context");
    if (marketCtx) marketCtx.textContent = puts.market_context || "";

    const propBody = document.getElementById("pp-put-proposals");
    if (propBody) {
      propBody.innerHTML = "";
      (puts.proposals || []).forEach((p) => {
        const tr = document.createElement("tr");
        const td0 = document.createElement("td");
        td0.appendChild(el("strong", null, p.title));
        td0.appendChild(document.createElement("br"));
        const code = document.createElement("code");
        code.textContent = p.instrument_code || "";
        td0.appendChild(code);
        td0.appendChild(document.createTextNode(" "));
        td0.appendChild(proposalStatusPill(p.status));
        tr.appendChild(td0);
        tr.appendChild(el("td", null, p.expiry_display));
        tr.appendChild(tdNum(p.limit_mid));
        tr.appendChild(tdNum(p.premium));
        tr.appendChild(tdNum(p.delta));
        tr.appendChild(tdNum(p.iv));
        tr.appendChild(tdNum(p.cash_needed));
        tr.appendChild(tdNum(p.breakeven));
        tr.appendChild(tdNum(p.buy_back_50));
        tr.appendChild(tdNum(p.stop_15_below_strike));
        propBody.appendChild(tr);
      });
    }

    const combined = document.getElementById("pp-put-combined");
    if (combined && puts.combined_summary) {
      combined.innerHTML = "";
      const strong = el("strong", null, "Both together:");
      combined.appendChild(strong);
      const rest = puts.combined_summary.replace(/^Both together:\s*/i, "");
      combined.appendChild(document.createTextNode(" " + rest));
    }

    const altBody = document.getElementById("pp-put-alternatives");
    if (altBody) {
      altBody.innerHTML = "";
      (puts.alternatives || []).forEach((a) => {
        const tr = document.createElement("tr");
        tr.appendChild(el("td", null, a.contract));
        tr.appendChild(tdNum(a.mid));
        tr.appendChild(tdNum(a.delta));
        tr.appendChild(tdNum(a.premium));
        tr.appendChild(tdNum(a.cash_needed));
        tr.appendChild(tdNum(a.breakeven));
        altBody.appendChild(tr);
      });
    }

    const caveats = document.getElementById("pp-put-caveats");
    if (caveats) {
      caveats.innerHTML = "";
      (puts.caveats || []).forEach((c) => {
        const li = document.createElement("li");
        if (c && typeof c === "object" && c.lead) {
          li.appendChild(el("strong", null, c.lead));
          li.appendChild(document.createTextNode(" " + (c.text || "")));
        } else {
          li.textContent = typeof c === "string" ? c : "";
        }
        caveats.appendChild(li);
      });
    }

    const sources = document.getElementById("pp-put-sources");
    if (sources && puts.sources) sources.textContent = puts.sources;

    const journalMount = document.getElementById("pp-wheel-journal-mount");
    const journal = data.journal || {};
    if (journalMount) {
      journalMount.innerHTML = "";
      const p = document.createElement("p");
      const pathCode = document.createElement("code");
      pathCode.textContent = journal.path || "";
      p.appendChild(document.createTextNode("The wheel journal is set up at "));
      p.appendChild(pathCode);
      p.appendChild(document.createTextNode(" on the shared box, but it has "));
      const strong = el("strong", null, "no trade rows yet");
      p.appendChild(strong);
      p.appendChild(
        document.createTextNode(
          ", only its column headings. There are " +
            String(journal.trade_count != null ? journal.trade_count : 0) +
            " logged trades, so there is no win rate, average win/loss or profit factor to report yet."
        )
      );
      journalMount.appendChild(p);
      const wrap = el("div", "algo-table-wrap");
      const table = el("table", "algo-table");
      const thead = document.createElement("thead");
      const headRow = document.createElement("tr");
      headRow.appendChild(el("th", null, "Journal columns"));
      thead.appendChild(headRow);
      table.appendChild(thead);
      const tbody = document.createElement("tbody");
      const tr = document.createElement("tr");
      const td = document.createElement("td");
      const cols = document.createElement("code");
      cols.textContent = journal.columns || "";
      td.appendChild(cols);
      tr.appendChild(td);
      tbody.appendChild(tr);
      table.appendChild(tbody);
      wrap.appendChild(table);
      journalMount.appendChild(wrap);
    }
  }

  function failMoomooPaper() {
    setPageMeta(null, true);
    showUnavailable(document.getElementById("pp-moomoo-accounts"), "data/moomoo-paper.json");
    showUnavailable(document.getElementById("pp-put-status-mount"), "data/moomoo-paper.json");
    showUnavailable(document.getElementById("pp-put-proposals"), "data/moomoo-paper.json");
    showUnavailable(document.getElementById("pp-put-alternatives"), "data/moomoo-paper.json");
    showUnavailable(document.getElementById("pp-wheel-journal-mount"), "data/moomoo-paper.json");
    const marketCtx = document.getElementById("pp-put-market-context");
    if (marketCtx) marketCtx.textContent = "";
    const combined = document.getElementById("pp-put-combined");
    if (combined) combined.textContent = "";
    const caveats = document.getElementById("pp-put-caveats");
    if (caveats) caveats.innerHTML = "";
    const sources = document.getElementById("pp-put-sources");
    if (sources) sources.textContent = "";
    const accountsSource = document.getElementById("pp-moomoo-accounts-source");
    if (accountsSource) accountsSource.textContent = "";
  }

  async function loadMoomooPaper() {
    if (!document.getElementById("pp-moomoo-accounts")) return;
    try {
      const res = await fetch("../data/moomoo-paper.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      setPageMeta(data.meta, false);
      renderMoomooPaper(data);
    } catch (err) {
      failMoomooPaper();
    }
  }

  function renderTradingViewPaper(data) {
    const alertsBody = document.getElementById("pp-tv-alerts");
    const alerts = data.alerts || {};
    if (alertsBody) {
      alertsBody.innerHTML = "";
      (alerts.items || []).forEach((a) => {
        const tr = document.createElement("tr");
        tr.appendChild(el("td", null, a.symbol));
        tr.appendChild(el("td", null, a.name));
        tr.appendChild(tdNum(String(a.strike)));
        const tdStatus = document.createElement("td");
        tdStatus.appendChild(alertStatusPill(a.status));
        tr.appendChild(tdStatus);
        tr.appendChild(el("td", null, a.fired_at_display));
        tr.appendChild(el("td", null, a.expires_display));
        tr.appendChild(el("td", null, a.why));
        alertsBody.appendChild(tr);
      });
    }
    const alertsSource = document.getElementById("pp-tv-alerts-source");
    if (alertsSource && alerts.source) {
      alertsSource.textContent = "Source: " + alerts.source;
    }

    const screener = data.screener || {};
    const runDate = document.getElementById("pp-screener-run-date");
    if (runDate) runDate.textContent = screener.run_display || "—";
    const total = document.getElementById("pp-screener-total");
    if (total) total.textContent = String(screener.total_count != null ? screener.total_count : "—");
    const priceDate = document.getElementById("pp-screener-price-date");
    if (priceDate) priceDate.textContent = screener.price_date_note || "—";
    const topBody = document.getElementById("pp-screener-top");
    if (topBody) {
      topBody.innerHTML = "";
      (screener.top || []).forEach((r) => {
        const tr = document.createElement("tr");
        tr.appendChild(el("td", null, r.symbol));
        tr.appendChild(el("td", null, r.company));
        tr.appendChild(tdNum(r.close_usd));
        tr.appendChild(tdNum(r.day_change));
        tr.appendChild(tdNum(r.rsi));
        tr.appendChild(tdNum(r.cash_one_put));
        topBody.appendChild(tr);
      });
    }
    const foot = document.getElementById("pp-screener-footnote");
    if (foot && screener.footnote) foot.textContent = screener.footnote;

    const pine = data.pine_script || {};
    const pineBody = document.getElementById("pp-pine-status");
    if (pineBody) {
      pineBody.innerHTML = "";
      const rows = [
        ["Saved in TradingView", pine.saved],
        [
          "Script ID",
          (pine.script_id ? pine.script_id + ", " : "") + "version " + (pine.version || "") + " · " + (pine.pine_version || ""),
        ],
        ["Patterns", pine.patterns],
        ["Markers", pine.markers],
        ["Alert options", pine.alert_options],
        ["Trend filter", pine.trend_filter],
        ["On the chart?", pine.on_chart],
      ];
      rows.forEach(([label, value]) => {
        const tr = document.createElement("tr");
        const th = document.createElement("th");
        th.scope = "row";
        th.textContent = label;
        tr.appendChild(th);
        const td = document.createElement("td");
        if (label === "Script ID" && pine.script_id) {
          const code = document.createElement("code");
          code.textContent = pine.script_id;
          td.appendChild(code);
          td.appendChild(document.createTextNode(", version " + pine.version + " · " + pine.pine_version));
        } else {
          td.textContent = value || "";
        }
        tr.appendChild(td);
        pineBody.appendChild(tr);
      });
    }
    const aaplHead = document.getElementById("pp-pine-aapl-heading");
    if (aaplHead && pine.aapl_test_heading) aaplHead.textContent = pine.aapl_test_heading;
    const aaplBody = document.getElementById("pp-pine-aapl-test");
    if (aaplBody) {
      aaplBody.innerHTML = "";
      (pine.aapl_test_pairs || []).forEach((pair) => {
        const tr = document.createElement("tr");
        tr.appendChild(el("td", null, pair.date_left));
        tr.appendChild(el("td", null, pair.pattern_left));
        tr.appendChild(el("td", null, pair.date_right));
        tr.appendChild(el("td", null, pair.pattern_right));
        aaplBody.appendChild(tr);
      });
    }
    const aaplNote = document.getElementById("pp-pine-aapl-note");
    if (aaplNote) aaplNote.textContent = pine.aapl_test_note || "";
    const symNotes = document.getElementById("pp-pine-symbol-notes");
    if (symNotes) {
      symNotes.innerHTML = "";
      (pine.symbol_notes || []).forEach((n) => {
        const li = document.createElement("li");
        li.appendChild(el("strong", null, n.symbol + ":"));
        li.appendChild(document.createTextNode(" " + n.text));
        symNotes.appendChild(li);
      });
    }

    const steps = document.getElementById("pp-next-steps");
    if (steps) {
      steps.innerHTML = "";
      (data.next_steps || []).forEach((s) => {
        const li = document.createElement("li");
        if (s.emphasis) li.appendChild(el("strong", null, s.emphasis));
        li.appendChild(document.createTextNode(" " + (s.text || "")));
        steps.appendChild(li);
      });
    }
  }

  function failTradingViewPaper() {
    setPageMeta(null, true);
    showUnavailable(document.getElementById("pp-tv-alerts"), "data/tradingview-paper.json");
    showUnavailable(document.getElementById("pp-screener-top"), "data/tradingview-paper.json");
    showUnavailable(document.getElementById("pp-pine-status"), "data/tradingview-paper.json");
    showUnavailable(document.getElementById("pp-pine-aapl-test"), "data/tradingview-paper.json");
    showUnavailable(document.getElementById("pp-next-steps"), "data/tradingview-paper.json");
    const alertsSource = document.getElementById("pp-tv-alerts-source");
    if (alertsSource) alertsSource.textContent = "";
    const foot = document.getElementById("pp-screener-footnote");
    if (foot) foot.textContent = "";
    const runDate = document.getElementById("pp-screener-run-date");
    if (runDate) runDate.textContent = "—";
    const total = document.getElementById("pp-screener-total");
    if (total) total.textContent = "—";
    const priceDate = document.getElementById("pp-screener-price-date");
    if (priceDate) priceDate.textContent = "—";
    const symNotes = document.getElementById("pp-pine-symbol-notes");
    if (symNotes) symNotes.innerHTML = "";
    const aaplNote = document.getElementById("pp-pine-aapl-note");
    if (aaplNote) aaplNote.textContent = "";
  }

  async function loadTradingViewPaper() {
    if (!document.getElementById("pp-tv-alerts")) return;
    try {
      const res = await fetch("../data/tradingview-paper.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      setPageMeta(data.meta, false);
      renderTradingViewPaper(data);
    } catch (err) {
      failTradingViewPaper();
    }
  }

  /* ---------- Versions ---------- */
  async function loadVersions() {
    const pageKey = document.body.getAttribute("data-page-key");
    if (!pageKey) return;
    const badge = document.getElementById("pp-version-badge");
    const dateEl = document.getElementById("pp-version-date");
    const body = document.getElementById("pp-version-history");
    try {
      const res = await fetch("../data/versions.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const versions = (data.pages && data.pages[pageKey] && data.pages[pageKey].versions) || [];
      const sorted = versions.slice().sort((a, b) => a.version - b.version);
      const current = sorted[sorted.length - 1];
      if (current) {
        if (badge) badge.textContent = "Version " + current.version;
        if (dateEl) dateEl.textContent = "Updated " + fmtDate(current.date) + " (Melbourne)";
      }
      if (body) {
        body.innerHTML = "";
        sorted
          .slice()
          .reverse()
          .forEach((v) => {
            const tr = document.createElement("tr");
            tr.appendChild(el("td", null, "Version " + v.version));
            tr.appendChild(el("td", null, fmtDate(v.date)));
            tr.appendChild(el("td", null, v.summary || ""));
            body.appendChild(tr);
          });
        if (!sorted.length) {
          const tr = document.createElement("tr");
          const td = el("td", "algo-muted", "No versions recorded yet.");
          td.colSpan = 3;
          tr.appendChild(td);
          body.appendChild(tr);
        }
      }
    } catch (err) {
      if (badge) badge.textContent = "Version unavailable";
      if (body) {
        body.innerHTML = "";
        const tr = document.createElement("tr");
        const td = el("td", "algo-muted", "Could not load data/versions.json.");
        td.colSpan = 3;
        tr.appendChild(td);
        body.appendChild(tr);
      }
    }
  }

  /* ---------- Candle journal ---------- */
  function pillForCandle(c) {
    if (c === "bullish") return "pp-pill pp-pill-bull";
    if (c === "bearish") return "pp-pill pp-pill-bear";
    return "pp-pill pp-pill-neutral";
  }

  function renderRead(entry) {
    const box = el("div", "pp-read");
    const head = el("div", "pp-read-head");
    head.appendChild(el("span", "pp-read-symbol", entry.symbol));
    head.appendChild(el("span", pillForCandle(entry.candle), (entry.candle || "neutral") + " candle"));
    (entry.patterns || []).forEach((p) => head.appendChild(el("span", "pp-pill", p)));
    if (!(entry.patterns || []).length) head.appendChild(el("span", "pp-pill", "no named pattern"));
    box.appendChild(head);
    box.appendChild(el("p", null, entry.reading || ""));
    const earlier = entry.earlier_patterns || [];
    if (earlier.length) {
      box.appendChild(
        el(
          "p",
          "pp-read-earlier",
          "Earlier: " + earlier.map((e) => e.pattern + " on " + fmtDate(e.date)).join("; ")
        )
      );
    }
    if (entry.source) box.appendChild(el("p", "pp-read-earlier", "Source: " + entry.source));
    return box;
  }

  async function loadCandleJournal() {
    const mount = document.getElementById("pp-candle-journal");
    if (!mount) return [];
    try {
      const res = await fetch("../data/candle-journal.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const entries = (data.entries || []).slice();
      const order = ["TSLA", "NVDA"];
      const rank = (sym) => (order.indexOf(sym) === -1 ? order.length : order.indexOf(sym));
      entries.sort(
        (a, b) =>
          (b.session_date || "").localeCompare(a.session_date || "") ||
          rank(a.symbol) - rank(b.symbol) ||
          a.symbol.localeCompare(b.symbol)
      );
      mount.innerHTML = "";
      const days = [];
      entries.forEach((e) => {
        if (!days.includes(e.session_date)) days.push(e.session_date);
      });
      days.forEach((day) => {
        const wrap = el("div", "pp-journal-day");
        wrap.appendChild(el("p", "pp-journal-date", "US trading day: " + fmtDate(day)));
        const reads = el("div", "pp-journal-reads");
        entries.filter((e) => e.session_date === day).forEach((e) => reads.appendChild(renderRead(e)));
        wrap.appendChild(reads);
        mount.appendChild(wrap);
      });
      if (!entries.length) mount.appendChild(el("p", "algo-muted", "No candle readings logged yet."));
      return entries;
    } catch (err) {
      mount.innerHTML = "";
      mount.appendChild(el("p", "algo-muted", "Could not load data/candle-journal.json."));
      return [];
    }
  }

  /* ---------- Personal notes (localStorage) ---------- */
  function readNotes() {
    try {
      const raw = global.localStorage.getItem(NOTES_KEY);
      const list = raw ? JSON.parse(raw) : [];
      return Array.isArray(list) ? list : [];
    } catch {
      return [];
    }
  }

  function writeNotes(list) {
    try {
      global.localStorage.setItem(NOTES_KEY, JSON.stringify(list));
      return true;
    } catch {
      return false;
    }
  }

  function todayMelbourne() {
    // en-CA gives YYYY-MM-DD
    return new Date().toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
  }

  function setupNotes(journalEntries) {
    const form = document.getElementById("pp-notes-form");
    if (!form) return;
    const dateInput = document.getElementById("pp-note-date");
    const textInput = document.getElementById("pp-note-text");
    const status = document.getElementById("pp-notes-status");
    const listEl = document.getElementById("pp-notes-list");
    if (dateInput && !dateInput.value) dateInput.value = todayMelbourne();

    function pickedPatterns() {
      return Array.from(form.querySelectorAll('input[name="pp-pattern"]:checked')).map((i) => i.value);
    }

    function render() {
      const notes = readNotes().sort((a, b) => (b.date || "").localeCompare(a.date || ""));
      if (listEl) {
        listEl.innerHTML = "";
        if (!notes.length) {
          listEl.appendChild(el("li", "algo-muted", "No notes yet. Write your first one above."));
        }
        notes.forEach((n) => {
          const li = document.createElement("li");
          const meta = el("div", "pp-note-meta", fmtDate(n.date) + (n.patterns && n.patterns.length ? " · Patterns: " + n.patterns.join(", ") : ""));
          const del = el("button", "pp-note-delete", "Delete");
          del.type = "button";
          del.addEventListener("click", () => {
            if (!global.confirm("Delete this note from " + fmtDate(n.date) + "?")) return;
            writeNotes(readNotes().filter((x) => x.id !== n.id));
            render();
          });
          meta.appendChild(del);
          li.appendChild(meta);
          li.appendChild(el("div", null, n.text || ""));
          listEl.appendChild(li);
        });
      }

      const days = new Set(notes.map((n) => n.date));
      const patterns = new Set();
      notes.forEach((n) => (n.patterns || []).forEach((p) => patterns.add(p)));
      const set = (id, v) => {
        const node = document.getElementById(id);
        if (node) node.textContent = String(v);
      };
      set("pp-progress-days", days.size);
      set("pp-progress-notes", notes.length);
      set("pp-progress-patterns", patterns.size);
      set("pp-progress-coach-days", new Set((journalEntries || []).map((e) => e.session_date)).size);
      const list = document.getElementById("pp-progress-pattern-list");
      if (list) list.textContent = patterns.size ? Array.from(patterns).sort().join(", ") : "None ticked yet.";
    }

    form.addEventListener("submit", (ev) => {
      ev.preventDefault();
      const date = dateInput ? dateInput.value : "";
      const text = textInput ? textInput.value.trim() : "";
      if (!date || !text) {
        if (status) status.textContent = "Pick a date and write a note first.";
        return;
      }
      const notes = readNotes();
      notes.push({
        id: "n" + Date.now(),
        date,
        text,
        patterns: pickedPatterns(),
        saved_at: new Date().toISOString(),
      });
      const ok = writeNotes(notes);
      if (status) status.textContent = ok ? "Saved in this browser." : "Could not save: browser storage is blocked.";
      if (ok) {
        if (textInput) textInput.value = "";
        form.querySelectorAll('input[name="pp-pattern"]:checked').forEach((i) => (i.checked = false));
      }
      render();
    });

    const exportBtn = document.getElementById("pp-notes-export");
    if (exportBtn) {
      exportBtn.addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(readNotes(), null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "beginner-notes-" + todayMelbourne() + ".json";
        a.click();
        URL.revokeObjectURL(a.href);
      });
    }

    render();
  }

  async function init() {
    loadVersions();
    await loadMoomooPaper();
    await loadTradingViewPaper();
    const journal = await loadCandleJournal();
    setupNotes(journal);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
