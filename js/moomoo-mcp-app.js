/**
 * Moomoo MCP capabilities browser — category tabs, scopes, live search
 */
(function () {
  if (!window.StocksAeroAuth?.requireAuth("../index.html")) return;

  const data = window.MOOMOO_MCP;
  if (!data) return;

  const grid = document.getElementById("mcp-tools-grid");
  const searchInput = document.getElementById("mcp-search");
  const tabList = document.getElementById("mcp-category-tabs");
  const countEl = document.getElementById("mcp-visible-count");
  const categoryCountsEl = document.getElementById("mcp-category-counts");
  const scopesEl = document.getElementById("mcp-oauth-scopes");

  let activeCategory = "all";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderScopes() {
    if (!scopesEl || !data.oauthScopes) return;
    scopesEl.innerHTML = data.oauthScopes
      .map(
        (s) =>
          `<li><code>${escapeHtml(s.label)}</code> — ${escapeHtml(s.note)}</li>`
      )
      .join("");
  }

  function renderCategoryCounts() {
    const parts = [
      `<strong>${data.toolCount}</strong> tools · Official MCP server · 71 quote · 12 account · 10 crypto · 8 paper · 5 live · 1 news`,
    ];
    data.categories.forEach((c) => {
      const n = data.tools.filter((t) => t.category === c.id).length;
      if (n > 0) parts.push(`${escapeHtml(c.label)}: <strong>${n}</strong>`);
    });
    categoryCountsEl.innerHTML = parts.join(" · ");
  }

  function buildTabs() {
    const tabs = [
      { id: "all", label: "All" },
      ...data.categories.filter((c) =>
        data.tools.some((t) => t.category === c.id)
      ),
    ].map((c) => ({ id: c.id, label: c.label }));
    tabList.innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" role="tab" data-category="${escapeHtml(t.id)}"${
            t.id === "all"
              ? ' class="active" aria-selected="true"'
              : ' aria-selected="false"'
          }>${escapeHtml(t.label)}</button>`
      )
      .join("");
    tabList.querySelectorAll("button").forEach((btn) => {
      btn.addEventListener("click", () => {
        tabList.querySelectorAll("button").forEach((b) => {
          b.classList.remove("active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("active");
        btn.setAttribute("aria-selected", "true");
        activeCategory = btn.getAttribute("data-category");
        renderCards();
      });
    });
  }

  function paramsHtml(params) {
    if (!params.length) {
      return '<p class="mcp-muted">No parameters (empty object).</p>';
    }
    const rows = params
      .map((p) => {
        const req = p.required
          ? '<span class="mcp-badge req">required</span>'
          : '<span class="mcp-badge opt">optional</span>';
        return `<li><code class="mcp-param-name">${escapeHtml(p.name)}</code> ${req}<span class="mcp-param-desc">${escapeHtml(p.description)}</span></li>`;
      })
      .join("");
    return `<ul class="mcp-param-list">${rows}</ul>`;
  }

  function notesHtml(notes) {
    if (!notes || !notes.length) return "";
    return `<div class="mcp-notes"><h4>Important notes</h4><ul>${notes
      .map((n) => `<li>${escapeHtml(n)}</li>`)
      .join("")}</ul></div>`;
  }

  function cardHtml(tool) {
    const catLabel =
      data.categories.find((c) => c.id === tool.category)?.label || tool.category;
    const scopeBadge = `<span class="mcp-badge scope mcp-scope-${escapeHtml(tool.accessClass)}" title="OAuth scope: ${escapeHtml(tool.scope)}">${escapeHtml(tool.accessLabel)} · ${escapeHtml(tool.scope)}</span>`;
    return `
<article class="mcp-card panel" data-category="${escapeHtml(tool.category)}" data-tool-id="${escapeHtml(tool.id)}">
  <header class="mcp-card-head">
    <div>
      <p class="mcp-card-category">${escapeHtml(catLabel)} ${scopeBadge}</p>
      <h3 class="mcp-card-title">${escapeHtml(tool.title)}</h3>
    </div>
    <code class="mcp-tool-id">${escapeHtml(tool.id)}</code>
  </header>
  <p class="mcp-summary">${escapeHtml(tool.summary)}</p>
  <details class="mcp-details">
    <summary>Parameters</summary>
    ${paramsHtml(tool.params)}
  </details>
  ${notesHtml(tool.notes)}
  <div class="mcp-example">
    <h4>Example prompt</h4>
    <p class="mcp-example-text">“${escapeHtml(tool.example)}”</p>
  </div>
</article>`;
  }

  function matchesSearch(tool, q) {
    if (!q) return true;
    const hay = [
      tool.id,
      tool.title,
      tool.summary,
      tool.description,
      tool.example,
      tool.scope,
      tool.accessLabel,
      ...(tool.params || []).map((p) => p.name + " " + p.description),
      ...(tool.notes || []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  }

  function renderCards() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const filtered = data.tools.filter((tool) => {
      const catOk = activeCategory === "all" || tool.category === activeCategory;
      return catOk && matchesSearch(tool, q);
    });
    grid.innerHTML = filtered.map(cardHtml).join("");
    if (countEl) {
      countEl.textContent =
        filtered.length === data.toolCount
          ? `Showing all ${data.toolCount} capabilities`
          : `Showing ${filtered.length} of ${data.toolCount} capabilities`;
    }
    grid.setAttribute("data-empty", filtered.length ? "false" : "true");
  }

  renderScopes();
  buildTabs();
  renderCategoryCounts();
  renderCards();

  let searchTimer;
  searchInput?.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderCards, 120);
  });
})();