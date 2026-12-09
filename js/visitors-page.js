/**
 * /Visitors/ — tracked paths and unique visitor counts from GoatCounter API.
 */
(function (global) {
  "use strict";

  const vc = () => global.StocksAeroVisitorCounter;
  const CONCURRENCY = 6;

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  function formatCount(n) {
    if (n == null) return "—";
    return n.toLocaleString("en-US");
  }

  function showSettingsNote(show) {
    const note = document.getElementById("visitors-settings-note");
    if (note) note.hidden = !show;
  }

  function renderRows(body, rows, sortKey, sortDir) {
    const sorted = rows.slice().sort((a, b) => {
      let cmp = 0;
      if (sortKey === "count") {
        const ac = a.count != null ? a.count : -1;
        const bc = b.count != null ? b.count : -1;
        cmp = ac - bc;
      } else {
        cmp = a.path.localeCompare(b.path);
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    body.innerHTML = "";
    sorted.forEach((row) => {
      const tr = document.createElement("tr");
      tr.dataset.path = row.path;
      const tdPath = el("td", null, row.path);
      const tdCount = el("td", "pp-num vis-count-cell", formatCount(row.count));
      if (row.newPage && row.count === 0) {
        tdCount.title = "No recorded views yet for this path";
      }
      tr.appendChild(tdPath);
      tr.appendChild(tdCount);
      body.appendChild(tr);
    });
  }

  function wireSort(headers, state, body) {
    headers.forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.sort;
        if (state.sortKey === key) {
          state.sortDir = state.sortDir === "asc" ? "desc" : "asc";
        } else {
          state.sortKey = key;
          state.sortDir = key === "count" ? "desc" : "asc";
        }
        headers.forEach((h) => {
          h.setAttribute("aria-sort", h.dataset.sort === state.sortKey ? state.sortDir + "ending" : "none");
        });
        renderRows(body, state.rows, state.sortKey, state.sortDir);
      });
    });
  }

  async function waitForCounterApi() {
    const deadline = Date.now() + 8000;
    while (!vc() && Date.now() < deadline) {
      await new Promise((r) => global.setTimeout(r, 25));
    }
    return vc();
  }

  async function loadTable() {
    const body = document.getElementById("visitors-paths-body");
    const totalEl = document.getElementById("visitors-site-total");
    const api = await waitForCounterApi();
    if (!body || !api) {
      if (body) {
        body.innerHTML = "";
        const tr = document.createElement("tr");
        const td = el("td", "algo-muted", "Visitor counter script did not load.");
        td.colSpan = 2;
        tr.appendChild(td);
        body.appendChild(tr);
      }
      return;
    }

    try {
      const res = await fetch("../data/tracked-pages.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const paths = (data.paths || []).slice();

      body.innerHTML = "";
      const loading = el("tr");
      const loadingTd = el("td", "algo-muted", "Loading visitor counts…");
      loadingTd.colSpan = 2;
      loading.appendChild(loadingTd);
      body.appendChild(loading);

      let forbidden = false;
      const results = await api.mapWithConcurrency(paths, CONCURRENCY, async (path) => {
        const result = await api.fetchVisitorCount(path);
        if (result.forbidden) forbidden = true;
        return {
          path,
          count: result.ok ? result.count : null,
          newPage: result.ok && result.newPage,
        };
      });

      const totalResult = await api.fetchVisitorCount(api.PATH_TOTAL);
      if (totalResult.forbidden) forbidden = true;
      if (totalEl) {
        if (totalResult.ok) {
          totalEl.textContent = formatCount(totalResult.count);
        } else if (totalResult.forbidden) {
          totalEl.textContent = "—";
        } else {
          totalEl.textContent = "—";
        }
      }

      showSettingsNote(forbidden);

      const state = { rows: results, sortKey: "path", sortDir: "asc" };
      const headers = document.querySelectorAll(".visitors-sort-btn");
      renderRows(body, state.rows, state.sortKey, state.sortDir);
      wireSort(headers, state, body);
    } catch {
      body.innerHTML = "";
      const tr = document.createElement("tr");
      const td = el("td", "algo-muted", "Could not load data/tracked-pages.json.");
      td.colSpan = 2;
      tr.appendChild(td);
      body.appendChild(tr);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadTable);
  } else {
    loadTable();
  }
})(window);