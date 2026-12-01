#!/usr/bin/env node
/**
 * Builds js/tradingview-mcp-tools.js from the TradingView MCP tools JSON schema.
 * Run: node scripts/build-mcp-tools-data.mjs [path-to-schema.json]
 */
import { readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaPath =
  process.argv[2] ||
  join(__dirname, "../TradingViewMCP/tools-schema.json");

const schema = JSON.parse(readFileSync(schemaPath, "utf8"));

const CATEGORIES = {
  "mcp-tv-search-symbols": "market",
  "mcp-tv-get-symbol-data": "market",
  "mcp-tv-get-symbol-data-batch": "market",
  "mcp-tv-get-ohlcv": "bars",
  "mcp-tv-get-technicals-rating": "bars",
  "mcp-tv-run-screener": "screener",
  "mcp-tv-get-screener-columns": "screener",
  "mcp-tv-get-news": "news",
  "mcp-tv-get-news-story": "news",
  "mcp-tv-get-documents": "news",
  "mcp-tv-get-document-view": "news",
  "mcp-tv-get-economic-calendar": "macro",
  "mcp-tv-get-economic-data": "macro",
  "mcp-tv-get-economic-symbols": "macro",
  "mcp-tv-create-pine-script": "pine",
  "mcp-tv-update-pine-script": "pine",
  "mcp-tv-get-pine-script-info": "pine",
  "mcp-tv-get-pine-script-source": "pine",
  "mcp-tv-search-pine-scripts": "pine",
  "mcp-tv-validate-pine-script": "pine",
  "mcp-tv-run-pine-indicator": "pine",
  "mcp-tv-run-pine-backtest": "pine",
  "mcp-watchlist-get-active-watchlist": "watchlist",
  "mcp-watchlist-list-watchlists": "watchlist",
  "mcp-watchlist-get-watchlist": "watchlist",
  "mcp-watchlist-create-watchlist": "watchlist",
  "mcp-watchlist-update-watchlist": "watchlist",
  "mcp-watchlist-delete-watchlist": "watchlist",
  "mcp-watchlist-add-to-watchlist": "watchlist",
  "mcp-watchlist-remove-from-watchlist": "watchlist",
  "mcp-tv-create-alert": "alerts",
  "mcp-tv-update-alert": "alerts",
  "mcp-tv-delete-alert": "alerts",
  "mcp-tv-get-alerts": "alerts",
  "mcp-tv-list-alerts": "alerts",
  "mcp-tv-get-alerts-log": "alerts",
  "mcp-tv-stop-alerts": "alerts",
  "mcp-tv-restart-alerts": "alerts",
};

const CATEGORY_META = {
  market: {
    id: "market",
    label: "Market Data & Quotes",
    blurb: "Resolve tickers and pull live screener columns for one symbol or a batch.",
  },
  bars: {
    id: "bars",
    label: "Historical Bars & Technicals",
    blurb: "OHLCV history and a full technical-indicator snapshot for one timeframe.",
  },
  screener: {
    id: "screener",
    label: "Screener",
    blurb: "Filter universes of stocks, crypto, forex, and more; discover valid column names.",
  },
  news: {
    id: "news",
    label: "News & Documents / Filings",
    blurb: "Headlines, story text, SEC filings, and earnings transcripts.",
  },
  macro: {
    id: "macro",
    label: "Economic & Macro Data",
    blurb: "Calendar events, economic time series, and indicator ticker catalog.",
  },
  pine: {
    id: "pine",
    label: "Pine Script & Backtesting",
    blurb: "Author, validate, run indicators, and backtest strategies on chart data.",
  },
  watchlist: {
    id: "watchlist",
    label: "Watchlists",
    blurb: "Create and manage TradingView watchlists tied to your account.",
  },
  alerts: {
    id: "alerts",
    label: "Alerts",
    blurb: "Create, list, pause, and inspect price alerts (simple conditions only via MCP).",
  },
};

const TITLES = {
  "mcp-tv-create-alert": "Create price alert",
  "mcp-tv-create-pine-script": "Save new Pine script",
  "mcp-tv-delete-alert": "Delete alerts",
  "mcp-tv-get-alerts": "Get alert details by ID",
  "mcp-tv-get-alerts-log": "Alert fire history",
  "mcp-tv-get-document-view": "Read filing or transcript text",
  "mcp-tv-get-documents": "List filings and transcripts",
  "mcp-tv-get-economic-calendar": "Macro economic calendar",
  "mcp-tv-get-economic-data": "Economic indicator time series",
  "mcp-tv-get-economic-symbols": "Economic indicator catalog",
  "mcp-tv-get-news": "Symbol news headlines",
  "mcp-tv-get-news-story": "Full news story text",
  "mcp-tv-get-ohlcv": "Historical OHLCV bars",
  "mcp-tv-get-pine-script-info": "Pine script metadata (compile or saved)",
  "mcp-tv-get-pine-script-source": "Download Pine script source",
  "mcp-tv-get-screener-columns": "Screener column catalog",
  "mcp-tv-get-symbol-data": "Single-symbol screener columns",
  "mcp-tv-get-symbol-data-batch": "Batch quotes (up to 50)",
  "mcp-tv-get-technicals-rating": "Technical ratings snapshot",
  "mcp-tv-list-alerts": "List all alerts",
  "mcp-tv-restart-alerts": "Resume paused alerts",
  "mcp-tv-run-pine-backtest": "Backtest Pine strategy",
  "mcp-tv-run-pine-indicator": "Run Pine indicator values",
  "mcp-tv-run-screener": "Run market screener",
  "mcp-tv-search-pine-scripts": "Search Pine scripts",
  "mcp-tv-search-symbols": "Search / resolve symbols",
  "mcp-tv-stop-alerts": "Pause alerts",
  "mcp-tv-update-alert": "Update alert settings",
  "mcp-tv-update-pine-script": "Update saved Pine script",
  "mcp-tv-validate-pine-script": "Validate Pine without saving",
  "mcp-watchlist-add-to-watchlist": "Add symbols to watchlist",
  "mcp-watchlist-create-watchlist": "Create watchlist",
  "mcp-watchlist-delete-watchlist": "Delete watchlist",
  "mcp-watchlist-get-active-watchlist": "Get active watchlist",
  "mcp-watchlist-get-watchlist": "Get watchlist by ID",
  "mcp-watchlist-list-watchlists": "List watchlists",
  "mcp-watchlist-remove-from-watchlist": "Remove symbols from watchlist",
  "mcp-watchlist-update-watchlist": "Rename / describe watchlist",
};

const EXAMPLES = {
  "mcp-tv-create-alert":
    "Alert me when NASDAQ:NVDA crosses above $950 on the daily chart, with mobile push enabled.",
  "mcp-tv-create-pine-script":
    "Save this RSI indicator Pine v6 code to my account under the name 'My RSI'.",
  "mcp-tv-delete-alert": "Delete alerts 123456 and 123457 from my TradingView account.",
  "mcp-tv-get-alerts":
    "Fetch full condition payloads for alert IDs 1001 and 1002 so I can recreate a variant.",
  "mcp-tv-get-alerts-log":
    "Show alert fires for the last 14 days on NASDAQ:TSLA, limit 50.",
  "mcp-tv-get-document-view":
    "Pull the text for document view id returned from the latest 10-K listing for NASDAQ:AAPL.",
  "mcp-tv-get-documents":
    "List quarterly reports and earnings transcripts for NASDAQ:MSFT in the past year.",
  "mcp-tv-get-economic-calendar":
    "US high-importance labor and prices events for the next two weeks.",
  "mcp-tv-get-economic-data":
    "Plot US year-over-year inflation (ECONOMICS:USIRYY) from 2020-01-01 to today.",
  "mcp-tv-get-economic-symbols":
    "Find all US inflation-related ECONOMICS tickers in the prce category.",
  "mcp-tv-get-news":
    "Latest 25 English headlines for NASDAQ:NVDA, page 2 using offset.",
  "mcp-tv-get-news-story":
    "Full article text for story urn from yesterday's NVDA headline list.",
  "mcp-tv-get-ohlcv":
    "Daily OHLCV for NYSE:SPY for the last 300 bars in row format.",
  "mcp-tv-get-pine-script-info":
    "Compile my draft strategy code without saving and list inputs and plots.",
  "mcp-tv-get-pine-script-source":
    "Download source for published script PUB;… version 1.0 if open source.",
  "mcp-tv-get-screener-columns":
    "Search screener columns containing 'rsi' for the stock market.",
  "mcp-tv-get-symbol-data":
    "For NASDAQ:AAPL return close, change, volume, and 52-week high columns.",
  "mcp-tv-get-symbol-data-batch":
    "Quote NVDA, AAPL, MSFT, GOOGL with the same columns in one call.",
  "mcp-tv-get-technicals-rating":
    "Daily technical snapshot and recommendation aggregates for NASDAQ:AMD.",
  "mcp-tv-list-alerts": "Show only active alerts on NASDAQ:COIN.",
  "mcp-tv-restart-alerts": "Resume paused alerts 90001 and 90002.",
  "mcp-tv-run-pine-backtest":
    "Backtest my saved USER strategy on NASDAQ:TSLA daily bars since 2019 with $25k capital.",
  "mcp-tv-run-pine-indicator":
    "Run the built-in RSI script on BINANCE:BTCUSDT 4h and return last 100 plot values.",
  "mcp-tv-run-screener":
    "US stocks in the S&P 500 with RSI below 35 and relative volume above 1.5, top 50 by volume.",
  "mcp-tv-search-pine-scripts":
    "Find community 'supertrend' strategies, limit 10.",
  "mcp-tv-search-symbols":
    "Resolve 'Singapore Airlines' to EXCHANGE:TICKER listings.",
  "mcp-tv-stop-alerts": "Pause alert 55555 without deleting its history.",
  "mcp-tv-update-alert":
    "Rename alert 44444 and turn off email notifications; keep mobile push on.",
  "mcp-tv-update-pine-script":
    "Push a new code version to my USER; script from the editor.",
  "mcp-tv-validate-pine-script":
    "Check this Pine snippet for compile errors before I run a backtest.",
  "mcp-watchlist-add-to-watchlist":
    "Append NASDAQ:PLTR and NYSE:IBM to watchlist id 12345.",
  "mcp-watchlist-create-watchlist":
    "Create 'US AI Leaders' with NVDA, MSFT, AVGO.",
  "mcp-watchlist-delete-watchlist": "Delete watchlist 67890.",
  "mcp-watchlist-get-active-watchlist":
    "What symbols are on my currently active watchlist?",
  "mcp-watchlist-get-watchlist":
    "Load watchlist 12345 including symbols (read-only if shared).",
  "mcp-watchlist-list-watchlists": "List all my TradingView watchlists with ids.",
  "mcp-watchlist-remove-from-watchlist":
    "Remove NYSE:F from watchlist 12345.",
  "mcp-watchlist-update-watchlist":
    "Rename watchlist 12345 to 'Dividend Picks' and add a short description.",
};

const SUMMARIES = {
  "mcp-tv-create-alert":
    "Creates a simple price-based alert on a symbol. Use when you want the assistant to set a cross or threshold notification on your chart without opening TradingView.",
  "mcp-tv-create-pine-script":
    "Persists new Pine Script in your account after compilation. Use when iterating on custom indicators or strategies you want saved for later runs or backtests.",
  "mcp-tv-delete-alert":
    "Permanently removes alerts and their fire history. Use when cleaning up old notifications.",
  "mcp-tv-get-alerts":
    "Returns full alert payloads including raw conditions for specific IDs. Use before cloning or debugging a complex alert setup.",
  "mcp-tv-get-alerts-log":
    "Shows when alerts fired with symbol, message, and webhook delivery status. Use to audit whether alerts triggered overnight.",
  "mcp-tv-get-document-view":
    "Fetches readable text for a filing or transcript view. Use after listing documents to read a 10-K, 8-K, or earnings call transcript.",
  "mcp-tv-get-documents":
    "Lists regulatory filings and transcripts with view IDs for follow-up reads. Use for fundamental research on a single ticker.",
  "mcp-tv-get-economic-calendar":
    "Returns scheduled macro releases with filters for country, category, and importance. Use to plan around CPI, jobs, or rate decisions.",
  "mcp-tv-get-economic-data":
    "Pulls historical actual values for an ECONOMICS: ticker. Use for charts of inflation, GDP, or employment trends.",
  "mcp-tv-get-economic-symbols":
    "Discovers valid ECONOMICS: tickers and categories. Use before calling get_economic_data so you do not guess indicator codes.",
  "mcp-tv-get-news":
    "Paginated headline feed for a symbol with provider and urgency metadata. Use for a quick news scan on a holding.",
  "mcp-tv-get-news-story":
    "Full story body from a headline id. Use when a headline summary is not enough for due diligence.",
  "mcp-tv-get-ohlcv":
    "Downloads bar history with optional date windows and paging. Use for custom charts, returns, or volatility math outside the dashboard.",
  "mcp-tv-get-pine-script-info":
    "Inspects script kind, inputs, and plots from code or a saved id. Use to understand parameters before run_pine_indicator or backtests.",
  "mcp-tv-get-pine-script-source":
    "Reads source for your scripts or open publications. Use to study or fork community indicators.",
  "mcp-tv-get-screener-columns":
    "Documents which column names are valid for screeners and quotes. Use before run_screener or get_symbol_data to avoid dropped columns.",
  "mcp-tv-get-symbol-data":
    "Flexible quote/fundamental-style columns for one symbol. Use as an escape hatch when you need specific screener fields for research.",
  "mcp-tv-get-symbol-data-batch":
    "Same columns for up to 50 symbols in one request. Use to compare a watchlist snapshot efficiently.",
  "mcp-tv-get-technicals-rating":
    "Single-bar technical indicator bundle plus Buy/Sell style aggregates. Use for a one-glance technical read on a timeframe.",
  "mcp-tv-list-alerts":
    "Normalized list of all alerts with optional symbol or active filters. Use to inventory what is currently armed.",
  "mcp-tv-restart-alerts":
    "Turns paused alerts back on without recreating conditions. Use after temporarily stopping noise during volatility.",
  "mcp-tv-run-pine-backtest":
    "Runs a strategy and returns performance metrics and recent trades. Use to evaluate rules before trading them live.",
  "mcp-tv-run-pine-indicator":
    "Computes latest plot values from an indicator on live data. Use to fetch RSI/MACD numbers without a screenshot.",
  "mcp-tv-run-screener":
    "Screens markets with filters, presets, and sorting. Use to discover tickers matching technical or liquidity criteria.",
  "mcp-tv-search-pine-scripts":
    "Text search across your scripts, built-ins, and publications. Use to find a script id before running or editing.",
  "mcp-tv-search-symbols":
    "Fuzzy match on names and tickers to EXCHANGE:TICKER form. Use whenever a user says a company name instead of a listing.",
  "mcp-tv-stop-alerts":
    "Pauses alerts while keeping settings and history. Use for temporary silencing.",
  "mcp-tv-update-alert":
    "Changes alert name, message, expiration, or notification channels. Use when you cannot change price conditions (recreate instead).",
  "mcp-tv-update-pine-script":
    "Saves a new version of your USER script. Use after editing code locally in the assistant.",
  "mcp-tv-validate-pine-script":
    "Fast compile check with line/column errors. Use in an edit-compile loop before backtests.",
  "mcp-watchlist-add-to-watchlist":
    "Appends symbols to an existing list (moves duplicates to end). Use to sync research names into TradingView.",
  "mcp-watchlist-create-watchlist":
    "Creates a named list with optional starting symbols. Use when organizing themes like ETFs or sectors.",
  "mcp-watchlist-delete-watchlist":
    "Removes a watchlist entirely. Use for housekeeping.",
  "mcp-watchlist-get-active-watchlist":
    "Returns the list currently selected in TradingView (or activates/creates default). Use to see what the UI is showing.",
  "mcp-watchlist-get-watchlist":
    "Loads any list by id, including read-only shared lists. Use when following someone else's public watchlist.",
  "mcp-watchlist-list-watchlists":
    "Enumerates your lists with ids for follow-up edits. Use before add/remove operations.",
  "mcp-watchlist-remove-from-watchlist":
    "Deletes symbols from a list. Use when trimming positions you no longer track.",
  "mcp-watchlist-update-watchlist":
    "Changes title or description metadata. Use for organizing many parallel lists.",
};

function schemaParams(inputSchema) {
  if (!inputSchema || !inputSchema.properties) return [];
  const required = new Set(inputSchema.required || []);
  return Object.entries(inputSchema.properties).map(([name, prop]) => ({
    name,
    required: required.has(name),
    description: prop.description || "",
  }));
}

function limitationNotes(toolId, description) {
  const notes = [];
  if (/webhook|MCP connections/i.test(description)) {
    notes.push(
      "Webhook alerts cannot be created or updated via MCP; use tradingview.com with 2FA for webhooks."
    );
  }
  if (/multi-condition|study/i.test(description) && toolId === "mcp-tv-create-alert") {
    notes.push(
      "Only simple price conditions are supported; multi-condition and study-based alerts are rejected."
    );
  }
  if (/status=\"starting\"|asynchronously/i.test(description)) {
    notes.push(
      'After create/update/restart, status is "starting"; confirm active state with list_alerts or get_alerts.'
    );
  }
  if (/Fundamentals.*not available|dropped/i.test(description)) {
    notes.push(
      "Many fundamentals, estimates, dividend, sector/industry, and ETF columns are unavailable and will be dropped from responses."
    );
  }
  if (/SECTOR_\*|INDUSTRY_\*/i.test(description)) {
    notes.push("Sector and industry symbols (SECTOR_*, INDUSTRY_*) are not available.");
  }
  if (/compile_failed|compile errors/i.test(description)) {
    notes.push("Invalid Pine code returns compile_failed with errors[]; fix and retry.");
  }
  if (/name_taken/i.test(description)) {
    notes.push("create_pine_script never overwrites an existing script name (name_taken).");
  }
  if (/PUB;|STD;.*can't be updated/i.test(description)) {
    notes.push("Only USER; scripts can be updated; fork published/built-ins with create_pine_script.");
  }
  if (/read_only=true/i.test(description)) {
    notes.push("Shared watchlists from other users are read-only.");
  }
  if (/never construct view ids/i.test(description)) {
    notes.push("view_id must come verbatim from get_documents; do not invent ids.");
  }
  if (/\*_percent.*0\.25 = 25%/i.test(description)) {
    notes.push("Backtest percent fields are fractions (0.25 = 25%); multiply by 100 for display.");
  }
  if (/Libraries are never returned/i.test(description)) {
    notes.push("Pine library scripts are excluded from search results.");
  }
  if (/bare ticker is resolved/i.test(description)) {
    notes.push(
      "Prefer EXCHANGE:TICKER (e.g. NASDAQ:AAPL); bare tickers may resolve to an unexpected listing."
    );
  }
  if (/date_from.*requires date_from/i.test(description) || toolId === "mcp-tv-run-pine-backtest") {
    if (/date_to.*requires date_from/i.test(description)) {
      notes.push("date_to requires date_from when narrowing the backtest window.");
    }
  }
  if (toolId === "mcp-tv-get-news-story" && /urn format/i.test(description)) {
    notes.push("Story id must be the urn from get_news, not a URL.");
  }
  if (toolId === "mcp-tv-get-pine-script-info") {
    notes.push("Pass exactly one of code or script_id.");
  }
  if (toolId === "mcp-tv-run-pine-indicator" || toolId === "mcp-tv-run-pine-backtest") {
    notes.push("Pass exactly one of code or script_id.");
  }
  if (notes.length === 0 && description.length > 120) {
    const trimmed = description.split(". ").slice(0, 2).join(". ");
    if (trimmed !== description.slice(0, trimmed.length)) notes.push(trimmed + ".");
  }
  return [...new Set(notes)];
}

const tools = schema.tools.map((t) => {
  const id = t.tool;
  const cat = CATEGORIES[id];
  if (!cat) throw new Error(`Missing category for ${id}`);
  return {
    id,
    category: cat,
    title: TITLES[id] || id,
    summary: SUMMARIES[id] || t.description.split(".")[0] + ".",
    description: t.description,
    params: schemaParams(t.inputSchema),
    notes: limitationNotes(id, t.description),
    example: EXAMPLES[id] || `Use ${id} with parameters from the schema for your research task.`,
  };
});

if (tools.length !== 38) {
  throw new Error(`Expected 38 tools, got ${tools.length}`);
}

const outPath = join(__dirname, "../js/tradingview-mcp-tools.js");
const body = `/* AUTO-GENERATED by scripts/build-mcp-tools-data.mjs — do not edit by hand */\n(function (global) {\n  global.TRADINGVIEW_MCP = {\n    serverUrl: "https://mcp.tradingview.com/mcp",\n    toolCount: ${tools.length},\n    categories: ${JSON.stringify(Object.values(CATEGORY_META), null, 2)},\n    tools: ${JSON.stringify(tools, null, 2)}\n  };\n})(typeof window !== "undefined" ? window : globalThis);\n`;

writeFileSync(outPath, body);
console.log(`Wrote ${tools.length} tools to ${outPath}`);