#!/usr/bin/env node
/**
 * Generates static stock/equity Grok Bot guide pages under GrokBots/bots/<slug>/index.html
 * and GrokBots/stock-guide-manifest.json for the directory UI.
 *
 * Run: node scripts/generate-grok-bot-guides.mjs
 */
import { readFileSync, writeFileSync, mkdirSync, rmSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const DATA_PATH = join(ROOT, "GrokBots/bots-data.json");
const BOTS_OUT = join(ROOT, "GrokBots/bots");
const MANIFEST_PATH = join(ROOT, "GrokBots/stock-guide-manifest.json");

/** @typedef {{ name: string, author?: string }} ExtraRule */

/** Bots in non-stocks/options categories included by explicit name (optional author filter). */
const EXTRA_EXACT = /** @type {ExtraRule[]} */ ([
  { name: "Equity Floor" },
  { name: "Stock Market Portfolio Manager" },
  { name: "Fenrir" },
  { name: "Chief of Finance" },
  { name: "Trading Desk Chief" },
  { name: "Wire" },
  { name: "Quant Backtest Lab · 量化回测台" },
  { name: "Strategy Lab" },
  { name: "Market Morning" },
  { name: "Premarket Desk · 盘前早报" },
  { name: "X Stock Chatter Scout" },
  { name: "Stock, Crypto & Polymarket Radar" },
  { name: "Sunday Open Brief" },
  { name: "Chief of Staff", author: "maplewoodjeff" },
  { name: "News Monitor" },
  { name: "Stock & AI-Tools Scout" },
  { name: "Ticker Wire" },
  { name: "Trading News Bot" },
  { name: "Tesla News" },
  { name: "Stock Video Summaries" },
  { name: "Morning Market Brief" },
  { name: "Risk Mitigator" },
  { name: "Rebalance Keeper" },
  { name: "VOO Exposure Bot" },
  { name: "Hold My Stock" },
  { name: "Bollinger Bands Bot" },
  { name: "9 EMA Pullback Scanner" },
  { name: "MACD Indicator Bot" },
  { name: "RSI Indicator Bot" },
  { name: "VWAP Indicator Bot" },
  { name: "Stochastic Indicator Bot" },
  { name: "Compression Scanner Grok bot" },
  { name: "Chart Signals" },
  { name: "Stockbroker · Trade ideas & watchlists" },
  { name: "Trading", author: "GreenWay____" },
  { name: "Elliott Wave Pro" },
  { name: "Livermore" },
  { name: "ShardiB2 monitor" },
  { name: "全球宏观分析师" },
  { name: "Mercado BR" },
  { name: "Ottopus Stock Desk" },
]);

function botId(url) {
  const m = String(url).match(/\/bot\/([^/?#]+)/);
  if (!m) throw new Error(`No bot id in url: ${url}`);
  return m[1];
}

function slugify(str) {
  return String(str)
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 72);
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * @param {object} bot
 */
function assignSubgroup(bot) {
  const cat = bot.categorySlug;
  const text = `${bot.name} ${bot.description}`.toLowerCase();

  const byCat = {
    options: "Equity Options",
    desk: "Full trading desks",
    backtest: "Backtesting",
    news: "News & sentiment",
    risk: "Risk & journals",
    signals: "Technical setups",
    macro: "Macro",
    crypto: "Tokenized & equity-adjacent",
  };
  if (cat !== "stocks") {
    if (bot.name === "Ottopus Stock Desk") return "Tokenized equities";
    return byCat[cat] || "General equity research";
  }

  if (/earnings|eps|guidance|transcript|whisper/.test(text)) return "Earnings";
  if (/filing|sec\b|10-k|10-q|8-k|insider|congress|13f|form 4/.test(text))
    return "Filings & Insiders";
  if (/dividend|yield|income|drip|voo|schd|etf hold|portfolio/.test(text))
    return "Portfolio & Dividends";
  if (
    /valuation|dcf|fundamental|pe ratio|balance sheet|financials|intrinsic|margin/.test(
      text
    )
  )
    return "Fundamentals & Valuation";
  if (/brazil|brasil|europe|asia|china|india|japan|uk\b|london|taiwan|korea/.test(text))
    return "Regional Equities";
  if (/broker|order flow|level 2|dark pool|ticket|execution/.test(text))
    return "Broker & Order-Flow";
  if (/catalyst|mover|gap |breakout|squeeze|short interest|halt/.test(text))
    return "Catalysts & Movers";
  if (/option|call spread|put spread|greeks/.test(text)) return "Equity Options";
  return "General equity research";
}

/**
 * @param {string} code
 * @param {string} label
 */
function modeDisplayLabel(code, label) {
  if (code === "T") return "Trades on its own";
  return label;
}

/**
 * @param {object} bot
 */
function workflowBullets(bot) {
  const desc = bot.description || "";
  const sentences = desc
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const workflow = sentences.filter((s) =>
    /when|daily|weekly|morning|premarket|alert|scan|watch|monitor|before|after|each|every|if you|asks you/i.test(
      s
    )
  );
  if (workflow.length > 0) return workflow;
  if (sentences.length > 0) {
    return [
      `The published hft.md summary centers on: ${sentences[0]}`,
      sentences[1]
        ? `It also notes: ${sentences[1]}`
        : "No additional workflow triggers are listed in the public directory blurb.",
    ].filter(Boolean);
  }
  return [
    "No workflow or trigger language appears in the public hft.md listing for this bot.",
  ];
}

/**
 * @param {object} bot
 */
function safetyNotes(bot) {
  const lines = [];
  const label = modeDisplayLabel(bot.modeCode, bot.mode);
  lines.push(
    `Listed mode: **${label}** — ${bot.modeTitle || "See hft.md for mode details."}`
  );
  if (bot.modeCode === "T") {
    lines.push(
      "This bot may place **real trades without per-ticket approval**. Cap size, use sandbox accounts when available, and read the full bot instructions on x.ai before connecting brokers or wallets."
    );
  } else if (bot.modeCode === "A") {
    lines.push(
      "Expect trade ideas or tickets that still need your explicit approval before any capital is at risk."
    );
  } else if (bot.modeCode === "P") {
    lines.push("Simulated fills only — useful for rehearsing a desk workflow before going live.");
  } else {
    lines.push("Research and reporting only; the listing states it does not place trades.");
  }
  lines.push(
    "Stocks Aero publishes only the same metadata shown on hft.md (name, @author, category, mode, and the short description). Full system prompts, tool lists, and broker integrations are not public."
  );
  return lines;
}

/**
 * @param {object} data
 * @param {object} bot
 */
function isIncludedBot(data, bot) {
  if (bot.categorySlug === "stocks") return true;
  if (bot.categorySlug === "options" && bot.name !== "Crypto Options bot") {
    return true;
  }
  return EXTRA_EXACT.some(
    (rule) =>
      rule.name === bot.name &&
      (rule.author == null || rule.author === bot.author)
  );
}

/**
 * @param {object[]} bots
 */
function assignUniqueSlugs(bots) {
  const used = new Map();
  return bots.map((bot) => {
    let base = slugify(bot.name);
    if (!base) base = slugify(botId(bot.url).slice(0, 12));
    let slug = base;
    if (used.has(slug)) {
      const auth = bot.author ? slugify(bot.author).slice(0, 24) : "";
      slug = auth ? `${base}-${auth}` : `${base}-${botId(bot.url).slice(0, 8)}`;
    }
    let n = 2;
    while (used.has(slug)) {
      slug = `${base}-${botId(bot.url).slice(0, 6)}-${n}`;
      n += 1;
    }
    used.set(slug, true);
    return { ...bot, slug, botId: botId(bot.url) };
  });
}

/**
 * @param {object} bot
 * @param {object[]} related
 */
function renderPage(bot, related) {
  const id = bot.botId;
  const subgroup = bot.stockFocus;
  const modeLabel = modeDisplayLabel(bot.modeCode, bot.mode);
  const author =
    bot.author && bot.author.trim()
      ? `@${escapeHtml(bot.author)}`
      : "Author not listed";
  const workflow = workflowBullets(bot);
  const safety = safetyNotes(bot);
  const riskBanner =
    bot.modeCode === "T"
      ? `<p class="grok-risk-banner" role="note"><strong>Autonomous trading risk:</strong> This bot is tagged for real trades on hft.md. Treat capital exposure as live unless you have confirmed otherwise inside Grok.</p>`
      : "";

  const relatedHtml =
    related.length === 0
      ? "<p class=\"grok-muted\">No other guides in this focus group yet.</p>"
      : `<ul class="grok-related-list">${related
          .map(
            (r) =>
              `<li><a href="../${escapeHtml(r.slug)}/">${escapeHtml(r.name)}</a> <span class="grok-related-meta">${escapeHtml(r.modeDisplay)}</span></li>`
          )
          .join("")}</ul>`;

  const workflowHtml = workflow
    .map((w) => `<li>${escapeHtml(w)}</li>`)
    .join("");

  const safetyHtml = safety
    .map((line) => {
      const escaped = escapeHtml(line);
      const html = escaped.replace(
        /\*\*([^*]+)\*\*/g,
        "<strong>$1</strong>"
      );
      return `<li>${html}</li>`;
    })
    .join("");

  const langBadge = bot.language
    ? `<span class="badge badge-lang">${escapeHtml(bot.language)}</span>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <meta name="description" content="${escapeHtml(bot.name)} — stock-focused Grok Bot guide from hft.md (${escapeHtml(subgroup)})." />
  <title>${escapeHtml(bot.name)} — Grok Bot Guide · Stocks Aero</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=JetBrains+Mono:wght@500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../../../css/styles.css" />
  <link rel="stylesheet" href="../../grok-bots.css" />
  <script src="../../../js/auth-guard.js" data-login="../../../index.html"></script>
</head>
<body class="grok-page grok-guide-page">
  <header class="grok-header">
    <div class="grok-header-inner">
      <div class="grok-brand">Stocks Aero <span>· Grok Bots</span></div>
      <nav class="grok-nav" aria-label="Site">
        <a href="../../../index.html">Home</a>
        <a href="../../../dashboard.html">Dashboard</a>
        <a href="../../../TradingViewMCP/">TradingViewMCP</a>
        <a href="../../index.html" aria-current="page">Grok Bots</a>
      </nav>
    </div>
  </header>

  <main class="grok-main grok-guide-main">
    <nav class="grok-breadcrumb" aria-label="Breadcrumb">
      <a href="../../index.html">← Grok Bots directory</a>
    </nav>

    <header class="grok-guide-hero">
      <p class="grok-guide-kicker">Stock bot guide · ${escapeHtml(subgroup)}</p>
      <h1>${escapeHtml(bot.name)}</h1>
      <p class="grok-guide-meta">${author} · ${escapeHtml(bot.category)} ${langBadge}</p>
      <div class="grok-guide-mode">
        <span class="badge badge-mode badge-mode-lg" data-mode="${escapeHtml(bot.modeCode)}" title="${escapeHtml(bot.modeTitle || "")}">${escapeHtml(modeLabel)}</span>
        <span class="badge badge-focus">${escapeHtml(subgroup)}</span>
      </div>
      ${riskBanner}
      <p class="grok-guide-blurb">${escapeHtml(bot.description)}</p>
      <div class="grok-guide-actions">
        <a class="btn-add-grok" href="${escapeHtml(bot.url)}" target="_blank" rel="noopener noreferrer">Add to Grok Bot</a>
        <a class="btn-guide-secondary" href="https://hft.md/grok-bots/#b=${escapeHtml(id)}" target="_blank" rel="noopener noreferrer">View desk on hft.md</a>
      </div>
    </header>

    <section class="grok-guide-section" aria-labelledby="overview-heading">
      <h2 id="overview-heading">Overview · What it covers</h2>
      <p>${escapeHtml(bot.description)}</p>
      <p class="grok-transparency">
        This page is a plain-English restatement of the public hft.md directory entry. It does not add tools, APIs, or prompts that are not documented there.
      </p>
    </section>

    <section class="grok-guide-section" aria-labelledby="workflow-heading">
      <h2 id="workflow-heading">Typical workflow &amp; triggers mentioned</h2>
      <ul class="grok-guide-list">${workflowHtml}</ul>
    </section>

    <section class="grok-guide-section" aria-labelledby="safety-heading">
      <h2 id="safety-heading">Safety &amp; mode notes</h2>
      <ul class="grok-guide-list grok-safety-list">${safetyHtml}</ul>
    </section>

    <section class="grok-guide-section" aria-labelledby="related-heading">
      <h2 id="related-heading">Related stock bots (${escapeHtml(subgroup)})</h2>
      ${relatedHtml}
    </section>
  </main>
  <script src="../../../js/auth-config.js"></script>
  <script src="../../../js/auth.js"></script>
  <script>window.StocksAeroAuth?.requireAuth("../../../index.html");</script>
</body>
</html>
`;
}

function main() {
  const data = JSON.parse(readFileSync(DATA_PATH, "utf8"));
  const included = data.bots.filter((b) => isIncludedBot(data, b));
  if (included.length === 0) throw new Error("No bots matched inclusion rules");

  let enriched = included.map((b) => ({
    ...b,
    stockFocus: assignSubgroup(b),
    modeDisplay: modeDisplayLabel(b.modeCode, b.mode),
  }));
  enriched = assignUniqueSlugs(enriched);

  const slugs = enriched.map((b) => b.slug);
  const slugSet = new Set(slugs);
  if (slugSet.size !== slugs.length) {
    throw new Error("Slug collision after disambiguation");
  }

  const byFocus = new Map();
  for (const b of enriched) {
    const key = b.stockFocus;
    if (!byFocus.has(key)) byFocus.set(key, []);
    byFocus.get(key).push(b);
  }

  rmSync(BOTS_OUT, { recursive: true, force: true });
  mkdirSync(BOTS_OUT, { recursive: true });

  const manifest = {
    generatedAt: new Date().toISOString(),
    source: data.source,
    guideCount: enriched.length,
    byBotId: {},
    bySlug: {},
  };

  for (const bot of enriched) {
    const peers = (byFocus.get(bot.stockFocus) || [])
      .filter((p) => p.botId !== bot.botId)
      .slice(0, 8)
      .map((p) => ({
        name: p.name,
        slug: p.slug,
        modeDisplay: p.modeDisplay,
      }));

    const dir = join(BOTS_OUT, bot.slug);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "index.html"), renderPage(bot, peers), "utf8");

    manifest.byBotId[bot.botId] = {
      slug: bot.slug,
      stockFocus: bot.stockFocus,
      name: bot.name,
      url: bot.url,
    };
    manifest.bySlug[bot.slug] = bot.botId;
  }

  writeFileSync(MANIFEST_PATH, JSON.stringify(manifest, null, 2) + "\n", "utf8");

  console.log(`Generated ${enriched.length} guide pages under GrokBots/bots/`);
  console.log(`Manifest: ${MANIFEST_PATH}`);
  console.log(
    `Breakdown: stocks=${enriched.filter((b) => b.categorySlug === "stocks").length}, options=${enriched.filter((b) => b.categorySlug === "options").length}, other=${enriched.filter((b) => !["stocks", "options"].includes(b.categorySlug)).length}`
  );
}

main();