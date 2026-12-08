/**
 * Shared behaviour for /MoomooPaper/, /TradingViewPaper/, /BeginnerStockLearner/, and /PT-TV-Aero/.
 * - Version badge + version history from ../data/versions.json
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
    const journal = await loadCandleJournal();
    setupNotes(journal);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})(window);
