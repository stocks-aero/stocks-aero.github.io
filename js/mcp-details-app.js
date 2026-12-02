/**
 * Combined Moomoo + TradingView MCP reference (145 tools)
 */
(function () {
  if (!window.StocksAeroAuth?.requireAuth("../index.html")) return;

  const data = window.MCP_DETAILS;
  if (!data) return;

  const grid = document.getElementById("mcp-tools-grid");
  const searchInput = document.getElementById("mcp-search");
  const tabList = document.getElementById("mcp-category-tabs");
  const serverTabs = document.getElementById("mcp-server-tabs");
  const countEl = document.getElementById("mcp-visible-count");
  const summaryEl = document.getElementById("mcp-details-summary");
  const accessFilter = document.querySelector(".mcp-access-filter");

  let activeServer = "all";
  let activeCategory = "all";
  let activeAccess = "all";

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function renderSummary() {
    if (!summaryEl) return;
    summaryEl.innerHTML = [
      `<strong>${data.toolCount}</strong> tools documented`,
      `Moomoo: <strong>${data.moomooCount}</strong>`,
      `TradingView: <strong>${data.tradingviewCount}</strong>`,
      `<a href="${escapeHtml(data.servers.moomoo.url)}">Moomoo endpoint</a>`,
      `<a href="${escapeHtml(data.servers.tradingview.url)}">TradingView endpoint</a>`,
    ].join(" · ");
  }

  function categoriesForServer() {
    if (activeServer === "moomoo") return data.moomooCategories;
    if (activeServer === "tradingview") return data.tradingviewCategories;
    return [...data.moomooCategories, ...data.tradingviewCategories];
  }

  function buildCategoryTabs() {
    const cats = categoriesForServer();
    const tabs = [{ id: "all", label: "All categories" }, ...cats];
    tabList.innerHTML = tabs
      .map(
        (t) =>
          `<button type="button" role="tab" data-category="${escapeHtml(t.id)}"${
            t.id === activeCategory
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
    if (!tabs.some((t) => t.id === activeCategory)) {
      activeCategory = "all";
    }
  }

  function serverBadge(tool) {
    const cls = tool.server === "moomoo" ? "moomoo" : "tradingview";
    return `<span class="mcp-server-pill ${cls}">${escapeHtml(tool.serverLabel)}</span>`;
  }

  function accessBadge(tool) {
    const scope =
      tool.server === "moomoo" && tool.scope
        ? ` · ${escapeHtml(tool.scope)}`
        : "";
    return `<span class="mcp-badge scope mcp-scope-${escapeHtml(tool.accessClass)}" title="Access">${escapeHtml(tool.accessLabel)}${scope}</span>`;
  }

  function paramsTable(params) {
    if (!params.length) {
      return '<p class="mcp-muted">No parameters (empty object).</p>';
    }
    const rows = params
      .map((p) => {
        const req = p.required
          ? '<span class="mcp-badge req">required</span>'
          : '<span class="mcp-badge opt">optional</span>';
        const en =
          p.enum && p.enum.length
            ? `<div class="mcp-param-enum"><strong>enum:</strong> ${escapeHtml(p.enum.join(", "))}</div>`
            : "";
        return `<tr>
          <td><code class="mcp-param-name">${escapeHtml(p.name)}</code></td>
          <td><code class="mcp-param-type">${escapeHtml(p.type || "any")}</code></td>
          <td>${req}</td>
          <td>${escapeHtml(p.description || "")}${en}</td>
        </tr>`;
      })
      .join("");
    return `<div class="mcp-table-wrap"><table class="mcp-param-table">
      <thead><tr><th>Name</th><th>Type</th><th></th><th>Description</th></tr></thead>
      <tbody>${rows}</tbody>
    </table></div>`;
  }

  function notesHtml(notes) {
    if (!notes || !notes.length) return "";
    return `<div class="mcp-notes"><h4>Important notes</h4><ul>${notes
      .map((n) => `<li>${escapeHtml(n)}</li>`)
      .join("")}</ul></div>`;
  }

  function cardHtml(tool) {
    const access = accessBadge(tool);
    return `
<article class="mcp-card panel" data-server="${escapeHtml(tool.server)}" data-category="${escapeHtml(tool.category)}" data-tool-id="${escapeHtml(tool.id)}" data-access="${escapeHtml(tool.accessKind)}">
  <header class="mcp-card-head">
    <div>
      <p class="mcp-card-category">${serverBadge(tool)} ${escapeHtml(tool.categoryLabel)} ${access}</p>
      <h3 class="mcp-card-title">${escapeHtml(tool.title)}</h3>
    </div>
    <div class="mcp-tool-id-row">
      <code class="mcp-tool-id">${escapeHtml(tool.id)}</code>
      <button type="button" class="mcp-copy-btn" data-copy="${escapeHtml(tool.id)}" title="Copy tool name">Copy</button>
    </div>
  </header>
  <p class="mcp-summary"><strong>Summary:</strong> ${escapeHtml(tool.summary)}</p>
  <details class="mcp-details mcp-details-desc">
    <summary>Full description</summary>
    <p class="mcp-full-desc">${escapeHtml(tool.description)}</p>
  </details>
  <details class="mcp-details">
    <summary>Parameters (${tool.params.length})</summary>
    ${paramsTable(tool.params)}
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
      tool.server,
      tool.categoryLabel,
      tool.accessLabel,
      tool.scope || "",
      ...(tool.params || []).map(
        (p) =>
          `${p.name} ${p.type} ${p.description} ${(p.enum || []).join(" ")}`
      ),
      ...(tool.notes || []),
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  }

  function renderCards() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const filtered = data.tools.filter((tool) => {
      const serverOk =
        activeServer === "all" || tool.server === activeServer;
      const catOk =
        activeCategory === "all" || tool.category === activeCategory;
      const accessOk =
        activeAccess === "all" || tool.accessKind === activeAccess;
      return serverOk && catOk && accessOk && matchesSearch(tool, q);
    });
    grid.innerHTML = filtered.map(cardHtml).join("");
    bindCopyButtons();
    const totalForServer =
      activeServer === "all"
        ? data.toolCount
        : activeServer === "moomoo"
          ? data.moomooCount
          : data.tradingviewCount;
    if (countEl) {
      countEl.textContent =
        filtered.length === totalForServer && activeCategory === "all" && !q && activeAccess === "all"
          ? `Showing all ${totalForServer} capabilities`
          : `Showing ${filtered.length} of ${totalForServer} (server filter) · ${data.toolCount} total`;
    }
    grid.setAttribute("data-empty", filtered.length ? "false" : "true");
  }

  function bindCopyButtons() {
    grid.querySelectorAll(".mcp-copy-btn").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const text = btn.getAttribute("data-copy");
        try {
          await navigator.clipboard.writeText(text);
          const prev = btn.textContent;
          btn.textContent = "Copied";
          setTimeout(() => {
            btn.textContent = prev;
          }, 1200);
        } catch {
          btn.textContent = "Failed";
        }
      });
    });
  }

  serverTabs?.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      serverTabs.querySelectorAll("button").forEach((b) => {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");
      activeServer = btn.getAttribute("data-server");
      activeCategory = "all";
      buildCategoryTabs();
      renderCards();
    });
  });

  accessFilter?.querySelectorAll("button").forEach((btn) => {
    btn.addEventListener("click", () => {
      accessFilter.querySelectorAll("button").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      activeAccess = btn.getAttribute("data-access");
      renderCards();
    });
  });

  renderSummary();
  buildCategoryTabs();
  renderCards();

  let searchTimer;
  searchInput?.addEventListener("input", () => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(renderCards, 120);
  });
})();