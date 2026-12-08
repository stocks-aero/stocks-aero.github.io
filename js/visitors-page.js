/**
 * /Visitors/ — lists tracked page paths from data/tracked-pages.json (read-only).
 */
(function (global) {
  "use strict";

  function el(tag, cls, text) {
    const n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }

  async function loadTrackedPaths() {
    const body = document.getElementById("visitors-paths-body");
    if (!body) return;
    try {
      const res = await fetch("../data/tracked-pages.json", { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      const data = await res.json();
      const paths = (data.paths || []).slice().sort((a, b) => a.localeCompare(b));
      body.innerHTML = "";
      paths.forEach((path) => {
        const tr = document.createElement("tr");
        const td = el("td", null, path);
        tr.appendChild(td);
        body.appendChild(tr);
      });
      if (!paths.length) {
        const tr = document.createElement("tr");
        const td = el("td", "algo-muted", "No tracked paths listed yet.");
        tr.appendChild(td);
        body.appendChild(tr);
      }
    } catch (err) {
      body.innerHTML = "";
      const tr = document.createElement("tr");
      const td = el("td", "algo-muted", "Could not load data/tracked-pages.json.");
      tr.appendChild(td);
      body.appendChild(tr);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", loadTrackedPaths);
  } else {
    loadTrackedPaths();
  }
})(window);