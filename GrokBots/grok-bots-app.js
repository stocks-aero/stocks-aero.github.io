(function () {
  "use strict";

  if (!window.StocksAeroAuth?.requireAuth("../index.html")) return;

  const listEl = document.getElementById("grok-bot-list");
  const countEl = document.getElementById("grok-result-count");
  const searchEl = document.getElementById("grok-search");
  const catChipsEl = document.getElementById("grok-cat-chips");
  const modeChipsEl = document.getElementById("grok-mode-chips");

  if (!listEl) return;

  /** @type {{ bots: object[], categories: object[], modes: object[], totalBots?: number }} */
  let data;

  /** @type {{ byBotId?: Record<string, { slug: string }>, guideCount?: number }} */
  let guideManifest = { byBotId: {} };

  let activeCategory = "all";
  let activeMode = "all";
  let activeGuide = "all";
  let searchQuery = "";

  function botIdFromUrl(url) {
    const parts = String(url || "").split("/bot/");
    return parts.length > 1 ? parts[1].split(/[?#]/)[0] : "";
  }

  function guideForBot(bot) {
    const id = botIdFromUrl(bot.url);
    return guideManifest.byBotId && guideManifest.byBotId[id];
  }

  function guideHref(slug) {
    return `bots/${slug}/`;
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function botMatchesSearch(bot, q) {
    if (!q) return true;
    const hay = [
      bot.name,
      bot.author,
      bot.description,
      bot.category,
      bot.language || "",
    ]
      .join(" ")
      .toLowerCase();
    return hay.includes(q);
  }

  function renderCard(bot) {
    const author =
      bot.author &&
      `<a class="grok-author" href="https://x.com/${escapeHtml(bot.author)}" target="_blank" rel="noopener noreferrer">@${escapeHtml(bot.author)}</a>`;

    const langBadge = bot.language
      ? `<span class="badge badge-lang">${escapeHtml(bot.language)}</span>`
      : "";

    const guide = guideForBot(bot);
    const guideBadge = guide
      ? `<span class="badge badge-guide" title="Full explanation page on Stocks Aero">Full guide</span>`
      : "";
    const titleInner = escapeHtml(bot.name);
    const titleHtml = guide
      ? `<h3><a class="grok-title-link" href="${escapeHtml(guideHref(guide.slug))}">${titleInner}</a></h3>`
      : `<h3>${titleInner}</h3>`;

    const actions = guide
      ? `<div class="grok-card-actions">
        <a class="btn-read-guide" href="${escapeHtml(guideHref(guide.slug))}">Read Guide →</a>
        <a class="btn-add-grok" href="${escapeHtml(bot.url)}" target="_blank" rel="noopener noreferrer">Add to Grok Bot</a>
      </div>`
      : `<a class="btn-add-grok" href="${escapeHtml(bot.url)}" target="_blank" rel="noopener noreferrer">Add to Grok Bot</a>`;

    const li = document.createElement("li");
    li.className = "grok-card";
    if (guide) li.classList.add("has-guide");
    li.dataset.cat = bot.categorySlug;
    li.dataset.mode = bot.modeCode;
    li.innerHTML = `
      <div class="grok-card-head">
        ${titleHtml}
        ${author || ""}
      </div>
      <p class="grok-desc">${escapeHtml(bot.description)}</p>
      <div class="grok-card-foot">
        <div class="grok-badges">
          <span class="badge badge-cat">${escapeHtml(bot.category)}</span>
          <span class="badge badge-mode" data-mode="${escapeHtml(bot.modeCode)}" title="${escapeHtml(bot.modeTitle || "")}">${escapeHtml(bot.mode)}</span>
          ${guideBadge}
          ${langBadge}
        </div>
        ${actions}
      </div>
    `;
    return li;
  }

  function getFiltered() {
    const q = searchQuery.trim().toLowerCase();
    return data.bots.filter((bot) => {
      if (activeCategory !== "all" && bot.categorySlug !== activeCategory) return false;
      if (activeMode !== "all" && bot.modeCode !== activeMode) return false;
      if (activeGuide === "guides" && !guideForBot(bot)) return false;
      return botMatchesSearch(bot, q);
    });
  }

  function updateList() {
    const filtered = getFiltered();
    listEl.replaceChildren();
    if (filtered.length === 0) {
      const empty = document.createElement("p");
      empty.className = "grok-empty";
      empty.textContent = "No bots match your filters. Try clearing search or category.";
      listEl.appendChild(empty);
    } else {
      const frag = document.createDocumentFragment();
      filtered.forEach((bot) => frag.appendChild(renderCard(bot)));
      listEl.appendChild(frag);
    }
    countEl.textContent = `Showing ${filtered.length} of ${data.totalBots || data.bots.length} bots`;
  }

  function setChipActive(container, attr, value) {
    container.querySelectorAll("button").forEach((btn) => {
      const match = btn.getAttribute(attr) === value;
      btn.classList.toggle("active", match);
      btn.setAttribute("aria-pressed", match ? "true" : "false");
    });
  }

  function bindChips(container, attr, onPick) {
    container.addEventListener("click", (e) => {
      const btn = e.target.closest("button");
      if (!btn || !container.contains(btn)) return;
      const val = btn.getAttribute(attr) || "all";
      onPick(val);
      setChipActive(container, attr, val);
      updateList();
    });
  }

  function bindSearch() {
    let t;
    searchEl.addEventListener("input", () => {
      clearTimeout(t);
      t = setTimeout(() => {
        searchQuery = searchEl.value;
        updateList();
      }, 120);
    });
  }

  const guideChipsEl = document.getElementById("grok-guide-chips");

  Promise.all([
    fetch("bots-data.json").then((r) => {
      if (!r.ok) throw new Error("Failed to load bot data");
      return r.json();
    }),
    fetch("stock-guide-manifest.json").then((r) => {
      if (!r.ok) return { byBotId: {} };
      return r.json();
    }),
  ])
    .then(([json, manifest]) => {
      data = json;
      guideManifest = manifest;
      if (data.bots.length !== 315) {
        console.warn("Expected 315 bots, got", data.bots.length);
      }
      const guideCountEl = document.getElementById("grok-guide-count");
      if (guideCountEl && manifest.guideCount) {
        guideCountEl.textContent = String(manifest.guideCount);
      }
      bindChips(catChipsEl, "data-cat", (v) => {
        activeCategory = v;
      });
      bindChips(modeChipsEl, "data-mode", (v) => {
        activeMode = v;
      });
      if (guideChipsEl) {
        bindChips(guideChipsEl, "data-guide", (v) => {
          activeGuide = v;
        });
      }
      bindSearch();
      updateList();
    })
    .catch((err) => {
      console.error(err);
      listEl.innerHTML =
        '<p class="grok-empty">Could not load the bot directory. Refresh the page.</p>';
    });
})();