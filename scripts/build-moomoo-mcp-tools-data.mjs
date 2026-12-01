#!/usr/bin/env node
/**
 * Builds js/moomoo-mcp-tools.js from MoomooMCP/tools-schema.json
 * Run: node scripts/build-moomoo-mcp-tools-data.mjs [path-to-schema.json]
 */
import { readFileSync, writeFileSync } from "fs";
import { dirname, join } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const schemaPath =
  process.argv[2] || join(__dirname, "../MoomooMCP/tools-schema.json");

const schema = JSON.parse(readFileSync(schemaPath, "utf8"));

/** @type {Record<string, string>} */
const CATEGORIES = {
  account_authorized_trd_accs: "account",
  account_cash_logs: "account",
  account_combo_trading_info: "account",
  account_fills_history: "account",
  account_funds: "account",
  account_order_fees: "account",
  account_order_fills_today: "account",
  account_orders_active: "account",
  account_orders_detail: "account",
  account_orders_history: "account",
  account_positions: "account",
  account_trading_info: "account",
  trading_margin_ratio: "live-trading",
  trading_order_cancel: "live-trading",
  trading_order_confirm: "live-trading",
  trading_order_place: "live-trading",
  trading_order_replace: "live-trading",
  sim_trade_account_list: "sim-trading",
  sim_trade_cancel_order: "sim-trading",
  sim_trade_cash_info: "sim-trading",
  sim_trade_history_order_list: "sim-trading",
  sim_trade_input_order: "sim-trading",
  sim_trade_max_buy_sell: "sim-trading",
  sim_trade_modify_order: "sim-trading",
  sim_trade_position_list: "sim-trading",
  crypto_account_active_orders: "crypto",
  crypto_account_cancel_order: "crypto",
  crypto_account_create_order: "crypto",
  crypto_account_fills: "crypto",
  crypto_account_fills_history: "crypto",
  crypto_account_modify_order: "crypto",
  crypto_account_order_detail: "crypto",
  crypto_account_order_history: "crypto",
  crypto_account_purchasing_power: "crypto",
  crypto_account_total_balance: "crypto",
  news_search: "news",
  quote_rt_data: "quotes-kline",
  quote_rt_ticker: "quotes-kline",
  quote_cur_kline: "quotes-kline",
  quote_history_kline: "quotes-kline",
  quote_stock_quote: "quotes-kline",
  quote_market_snapshot: "quotes-kline",
  quote_order_book: "quotes-kline",
  quote_stock_basicinfo: "quotes-kline",
  quote_option_chain: "options-warrants",
  quote_option_exercise_probability: "options-warrants",
  quote_option_expiration_date: "options-warrants",
  quote_option_screen: "options-warrants",
  quote_option_strategy: "options-warrants",
  quote_option_strategy_spread: "options-warrants",
  quote_option_volatility: "options-warrants",
  quote_combo_option_quote: "options-warrants",
  quote_warrant_screen: "options-warrants",
  quote_user_security: "watchlists-market",
  quote_user_security_group: "watchlists-market",
  quote_modify_user_security: "watchlists-market",
  quote_market_state: "watchlists-market",
  quote_trading_days: "watchlists-market",
  quote_plate_list: "watchlists-market",
  quote_plate_stock: "watchlists-market",
  quote_owner_plate: "watchlists-market",
  quote_valuation_index_stock_plate_list: "watchlists-market",
  quote_valuation_index_component_stock_list: "watchlists-market",
  quote_valuation_plate_stock_list: "watchlists-market",
  quote_company_executive_background: "fundamentals",
  quote_company_executives: "fundamentals",
  quote_company_operational_efficiency: "fundamentals",
  quote_company_profile: "fundamentals",
  quote_financials_earnings_price_history: "fundamentals",
  quote_financials_earnings_price_move: "fundamentals",
  quote_financials_revenue_breakdown: "fundamentals",
  quote_financials_statements: "fundamentals",
  quote_shareholders_holder_detail: "fundamentals",
  quote_shareholders_holding_changes: "fundamentals",
  quote_shareholders_institutional: "fundamentals",
  quote_shareholders_overview: "fundamentals",
  quote_research_analyst_consensus: "fundamentals",
  quote_research_morningstar_report: "fundamentals",
  quote_research_rating_summary: "fundamentals",
  quote_valuation_detail: "fundamentals",
  quote_insider_holder_list: "fundamentals",
  quote_insider_trade_list: "fundamentals",
  quote_capital_distribution: "capital-flow",
  quote_capital_flow: "capital-flow",
  quote_capital_flow_history: "capital-flow",
  quote_top_ten_brokers: "capital-flow",
  quote_top_ten_brokers_history: "capital-flow",
  quote_corporate_actions_buybacks: "corporate-ipo",
  quote_corporate_actions_dividends: "corporate-ipo",
  quote_corporate_actions_rehab: "corporate-ipo",
  quote_corporate_actions_stock_splits: "corporate-ipo",
  quote_ipo_list_cn: "corporate-ipo",
  quote_ipo_list_hk: "corporate-ipo",
  quote_ipo_list_my: "corporate-ipo",
  quote_ipo_list_sg: "corporate-ipo",
  quote_ipo_list_us: "corporate-ipo",
  quote_stock_screen: "screening",
  quote_community_search: "screening",
  quote_unusual_capital: "screening",
  quote_unusual_derivatives: "screening",
  quote_unusual_technical: "screening",
  quote_future_info: "screening",
  quote_referencefuture_list: "screening",
  quote_short_interest: "screening",
  quote_daily_short_volume: "screening",
  quote_economic_calendar_hot: "calendar",
  quote_economic_calendar_search: "calendar",
};

const CATEGORY_META = [
  {
    id: "quotes-kline",
    label: "Quotes & K-Lines",
    blurb: "Real-time ticks, snapshots, depth, and bar history.",
  },
  {
    id: "options-warrants",
    label: "Options & Warrants",
    blurb: "Chains, vol, screens, spreads, and combo option quotes.",
  },
  {
    id: "watchlists-market",
    label: "Watchlists & Market Info",
    blurb: "Custom lists, market hours, plates, and indices.",
  },
  {
    id: "fundamentals",
    label: "Fundamentals & Ownership",
    blurb: "Financials, insiders, institutions, and research ratings.",
  },
  {
    id: "capital-flow",
    label: "Capital Flow & Brokers",
    blurb: "Money flow, distribution, and top-broker activity.",
  },
  {
    id: "corporate-ipo",
    label: "Corporate Actions & IPO",
    blurb: "Splits, dividends, buybacks, and regional IPO calendars.",
  },
  {
    id: "screening",
    label: "Screeners & Unusual Activity",
    blurb: "Stock/option screens, futures, short interest, and alerts.",
  },
  {
    id: "calendar",
    label: "Economic Calendar",
    blurb: "Macro event search and trending releases.",
  },
  {
    id: "account",
    label: "Account & Portfolio",
    blurb: "Balances, positions, orders, fills, and cash logs.",
  },
  {
    id: "live-trading",
    label: "Live Trading",
    blurb: "Place, replace, cancel, and confirm real brokerage orders.",
  },
  {
    id: "sim-trading",
    label: "Paper / Simulated Trading",
    blurb: "Practice accounts, simulated orders, and paper positions.",
  },
  {
    id: "crypto",
    label: "Crypto",
    blurb: "Crypto balances, orders, fills, and trading power.",
  },
  { id: "news", label: "News", blurb: "Search headlines and stories across markets." },
];

/** @type {Record<string, string>} */
const TITLES = {
  account_authorized_trd_accs: "List authorized trading accounts",
  account_cash_logs: "Account cash flow ledger",
  account_combo_trading_info: "Combo order margin & buying power",
  account_fills_history: "Historical trade fills",
  account_funds: "Account cash balances",
  account_order_fees: "Order fee breakdown",
  account_order_fills_today: "Today's fills for an order",
  account_orders_active: "Active live orders",
  account_orders_detail: "Single order detail",
  account_orders_history: "Historical orders",
  account_positions: "Open positions",
  account_trading_info: "Account trading limits & rules",
  trading_margin_ratio: "Margin ratio inquiry",
  trading_order_cancel: "Cancel live order",
  trading_order_confirm: "Confirm staged order",
  trading_order_place: "Place live order",
  trading_order_replace: "Replace live order",
  sim_trade_account_list: "List paper trading accounts",
  sim_trade_cancel_order: "Cancel simulated order",
  sim_trade_cash_info: "Paper account cash",
  sim_trade_history_order_list: "Paper order history",
  sim_trade_input_order: "Submit paper order",
  sim_trade_max_buy_sell: "Max buy/sell for paper trade",
  sim_trade_modify_order: "Modify simulated order",
  sim_trade_position_list: "Paper positions",
  crypto_account_active_orders: "Active crypto orders",
  crypto_account_cancel_order: "Cancel crypto order",
  crypto_account_create_order: "Place crypto order",
  crypto_account_fills: "Crypto fills (paged)",
  crypto_account_fills_history: "Crypto fill history",
  crypto_account_modify_order: "Modify crypto order",
  crypto_account_order_detail: "Crypto order detail",
  crypto_account_order_history: "Crypto order history",
  crypto_account_purchasing_power: "Crypto buying power",
  crypto_account_total_balance: "Crypto account balance",
  news_search: "Search market news",
  quote_rt_data: "Real-time quote (full)",
  quote_rt_ticker: "Real-time ticker tape",
  quote_cur_kline: "Current / latest K-line",
  quote_history_kline: "Historical K-line bars",
  quote_stock_quote: "Stock quote snapshot",
  quote_market_snapshot: "Whole-market snapshot",
  quote_order_book: "Level order book",
  quote_stock_basicinfo: "Symbol reference data",
  quote_option_chain: "Listed option chain",
  quote_option_exercise_probability: "Option exercise probability",
  quote_option_expiration_date: "Option expiration dates",
  quote_option_screen: "Option screener",
  quote_option_strategy: "Option strategy analyzer",
  quote_option_strategy_spread: "Option spread quote",
  quote_option_volatility: "Implied volatility surface",
  quote_combo_option_quote: "Multi-leg option quote",
  quote_warrant_screen: "Warrant screener",
  quote_user_security: "User watchlist symbols",
  quote_user_security_group: "Watchlist groups",
  quote_modify_user_security: "Edit watchlist symbols",
  quote_market_state: "Global market session state",
  quote_trading_days: "Market trading calendar",
  quote_plate_list: "Industry / concept plates",
  quote_plate_stock: "Stocks in a plate",
  quote_owner_plate: "Plates for a symbol",
  quote_valuation_index_stock_plate_list: "Index-linked plates",
  quote_valuation_index_component_stock_list: "Index constituents",
  quote_valuation_plate_stock_list: "Valuation plate members",
  quote_company_executive_background: "Executive biography",
  quote_company_executives: "Management roster",
  quote_company_operational_efficiency: "Operating efficiency metrics",
  quote_company_profile: "Company profile",
  quote_financials_earnings_price_history: "Earnings vs price history",
  quote_financials_earnings_price_move: "Post-earnings price move stats",
  quote_financials_revenue_breakdown: "Revenue segment breakdown",
  quote_financials_statements: "Financial statements",
  quote_shareholders_holder_detail: "Major holder detail",
  quote_shareholders_holding_changes: "Holder position changes",
  quote_shareholders_institutional: "Institutional holders",
  quote_shareholders_overview: "Shareholder overview",
  quote_research_analyst_consensus: "Analyst consensus",
  quote_research_morningstar_report: "Morningstar report",
  quote_research_rating_summary: "Combined rating summary",
  quote_valuation_detail: "Valuation multiples",
  quote_insider_holder_list: "Insider holders",
  quote_insider_trade_list: "Insider transactions",
  quote_capital_distribution: "Capital distribution histogram",
  quote_capital_flow: "Capital flow series",
  quote_capital_flow_history: "Historical capital flow",
  quote_top_ten_brokers: "Top-10 brokers today",
  quote_top_ten_brokers_history: "Top-10 broker history",
  quote_corporate_actions_buybacks: "Share buybacks",
  quote_corporate_actions_dividends: "Dividend history",
  quote_corporate_actions_rehab: "Price adjustments (rehab)",
  quote_corporate_actions_stock_splits: "Stock splits",
  quote_ipo_list_cn: "China IPO calendar",
  quote_ipo_list_hk: "Hong Kong IPO calendar",
  quote_ipo_list_my: "Malaysia IPO calendar",
  quote_ipo_list_sg: "Singapore IPO calendar",
  quote_ipo_list_us: "US IPO calendar",
  quote_stock_screen: "Stock screener",
  quote_community_search: "Community symbol search",
  quote_unusual_capital: "Unusual capital activity",
  quote_unusual_derivatives: "Unusual derivatives flow",
  quote_unusual_technical: "Unusual technical signals",
  quote_future_info: "Listed futures reference",
  quote_referencefuture_list: "Reference futures list",
  quote_short_interest: "Short interest",
  quote_daily_short_volume: "Daily short volume",
  quote_economic_calendar_hot: "Trending economic events",
  quote_economic_calendar_search: "Search economic calendar",
};

function schemaParams(inputSchema, prefix = "") {
  if (!inputSchema?.properties) return [];
  const required = new Set(inputSchema.required || []);
  /** @type {Array<{name: string, required: boolean, description: string}>} */
  const out = [];
  for (const [name, prop] of Object.entries(inputSchema.properties)) {
    const path = prefix ? `${prefix}.${name}` : name;
    if (prop.type === "object" && prop.properties) {
      out.push(...schemaParams(prop, path));
    } else {
      out.push({
        name: path,
        required: required.has(name),
        description: prop.description || (prop.enum ? `Enum: ${prop.enum.join(", ")}` : ""),
      });
    }
  }
  return out;
}

function accessMeta(toolId) {
  if (toolId === "quote_modify_user_security") {
    return { scope: "quote:write", accessLabel: "Write", accessClass: "write" };
  }
  if (toolId.startsWith("quote_") || toolId.startsWith("news_")) {
    return { scope: "quote:read", accessLabel: "Read-only", accessClass: "read" };
  }
  if (toolId.startsWith("account_") || toolId === "trading_margin_ratio") {
    return { scope: "trade:read", accessLabel: "Read-only", accessClass: "read" };
  }
  if (toolId.startsWith("trading_order_")) {
    return {
      scope: "trade:write",
      accessLabel: "Live trade",
      accessClass: "trade-write",
    };
  }
  if (toolId.startsWith("crypto_account_")) {
    if (/(create|modify|cancel)_order/.test(toolId)) {
      return {
        scope: "trade:write",
        accessLabel: "Live trade",
        accessClass: "trade-write",
      };
    }
    return { scope: "trade:read", accessLabel: "Read-only", accessClass: "read" };
  }
  if (toolId.startsWith("sim_trade_")) {
    if (/(input|modify|cancel)_order/.test(toolId)) {
      return {
        scope: "trade:write",
        accessLabel: "Simulated trade",
        accessClass: "sim-write",
      };
    }
    return { scope: "trade:read", accessLabel: "Read-only", accessClass: "read" };
  }
  return { scope: "quote:read", accessLabel: "Read-only", accessClass: "read" };
}

function limitationNotes(toolId, description) {
  const notes = [];
  if (/US\.AAPL|HK\.00700|market\.symbol/i.test(description)) {
    notes.push("Symbol codes use market.symbol format (e.g. US.AAPL, HK.00700).");
  }
  if (/microsecond timestamp/i.test(description)) {
    notes.push("Time fields use Unix microsecond timestamps unless noted otherwise.");
  }
  if (/sim_trade_account_list/i.test(description) && toolId === "account_authorized_trd_accs") {
    notes.push(
      "Before live trades, also call sim_trade_account_list and let the user confirm the account."
    );
  }
  if (/real order|place an order|executes a trade/i.test(description)) {
    notes.push("trade:write tools can place, modify, or cancel real orders — confirm with the user first.");
  }
  if (/page_flag|pagination/i.test(description)) {
    notes.push("Paginated responses: pass page_flag from the prior response for the next page.");
  }
  if (/enumeration|enum type/i.test(description) && notes.length < 4) {
    const enumHint = description.match(/values?:?\s*([^.]{0,120})/i);
    if (enumHint) notes.push(`See schema enums in the API description: ${enumHint[1].trim()}.`);
  }
  if (toolId.startsWith("trading_order_") || toolId === "sim_trade_input_order") {
    notes.push("Requires a confirmed acc_id from account_authorized_trd_accs or sim_trade_account_list.");
  }
  if (notes.length === 0 && description.length > 100) {
    const sentences = description.split(/(?<=[.!?])\s+/).slice(0, 2);
    notes.push(sentences.join(" "));
  }
  return [...new Set(notes)].slice(0, 5);
}

function summaryFromDescription(desc) {
  const first = desc.split(/(?<=[.!?])\s+/)[0];
  if (first.length > 220) return first.slice(0, 217) + "…";
  return first.endsWith(".") ? first : first + ".";
}

function examplePrompt(toolId, title) {
  const symbol = "US.AAPL";
  const examples = {
    account_authorized_trd_accs:
      "List every brokerage account I'm allowed to trade and which markets each supports.",
    account_positions:
      `Show open positions and average cost for my default account on ${symbol} and HK.00700.`,
    account_orders_active: "What live stock orders are still working on my US margin account?",
    trading_order_place:
      `After I confirm the account, place a limit buy for 10 shares of ${symbol} at $220.`,
    trading_order_cancel: "Cancel order ID 12345678 on the account I picked earlier.",
    sim_trade_input_order:
      `On my paper account, buy 100 shares of ${symbol} at market for a strategy test.`,
    quote_history_kline:
      `Pull daily K-lines for HK.00700 for the last 200 sessions.`,
    quote_stock_screen:
      "Screen US stocks with market cap above $50B and volume spike vs 20-day average.",
    quote_option_chain: `List the next monthly option chain for ${symbol} with strikes near the money.`,
    news_search: `Search recent English news mentioning ${symbol} and NVDA.`,
    crypto_account_total_balance: "Summarize my crypto wallet balances and USD equivalent.",
  };
  if (examples[toolId]) return examples[toolId];
  return `Use ${toolId} — ${title.toLowerCase()} — with the parameters that match my question.`;
}

const tools = schema.tools.map((t) => {
  const id = t.tool;
  const category = CATEGORIES[id];
  if (!category) throw new Error(`Missing category for ${id}`);
  const title = TITLES[id] || id;
  const access = accessMeta(id);
  return {
    id,
    category,
    title,
    summary: summaryFromDescription(t.description),
    description: t.description,
    params: schemaParams(t.inputSchema),
    notes: limitationNotes(id, t.description),
    example: examplePrompt(id, title),
    scope: access.scope,
    accessLabel: access.accessLabel,
    accessClass: access.accessClass,
  };
});

if (tools.length !== 107) {
  throw new Error(`Expected 107 tools, got ${tools.length}`);
}

const scopes = [
  {
    id: "quote:read",
    label: "quote:read",
    note: "Read-only market data, news, and most quote endpoints.",
  },
  {
    id: "quote:write",
    label: "quote:write",
    note: "Mutate user quote data (e.g. watchlists via quote_modify_user_security).",
  },
  {
    id: "trade:read",
    label: "trade:read",
    note: "Read-only balances, positions, orders, and paper-trading state.",
  },
  {
    id: "trade:write",
    label: "trade:write",
    note: "Place, modify, cancel, or confirm real orders (and simulated orders on paper accounts).",
  },
];

const outPath = join(__dirname, "../js/moomoo-mcp-tools.js");
const body = `/* AUTO-GENERATED by scripts/build-moomoo-mcp-tools-data.mjs — do not edit by hand */
(function (global) {
  global.MOOMOO_MCP = {
    serverUrl: "https://mcp.moomoo.com/mcp",
    toolCount: ${tools.length},
    oauthScopes: ${JSON.stringify(scopes, null, 2)},
    categories: ${JSON.stringify(CATEGORY_META, null, 2)},
    tools: ${JSON.stringify(tools, null, 2)}
  };
})(typeof window !== "undefined" ? window : globalThis);
`;

writeFileSync(outPath, body);
console.log(`Wrote ${tools.length} tools to ${outPath}`);