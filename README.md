# Stocks Aero — US Stock Tracking Dashboard

Static GitHub Pages site for monitoring US equities from **Melbourne** (`Australia/Melbourne`, AEDT/AEST) and **Singapore** (`Asia/Singapore`, SGT). No build step — publish directly from the repository root on `main`.

Live site: [https://stocks-aero.github.io](https://stocks-aero.github.io) (after Pages is enabled)

## Features

- **Login gate** (`index.html`) — client-side SHA-256 verification via Web Crypto API
- **6-zone dashboard** (`dashboard.html`):
  1. Tri-clock (New York, Melbourne, Singapore) + US market session pill and countdown (with next transition in MEL/SGT)
  2. 24-hour session timeline strip with live “Now” markers
  3. Market pulse KPIs (S&P 500, NASDAQ 100, Dow, VIX, US 10Y, USD/AUD, USD/SGD)
  4. Watchlist & holdings table + overnight rail (gainers/losers/alerts, earnings/macro calendar, news)
  5. Demo data out of the box + optional Finnhub live quotes/news
- TradingView chart drawer with offline canvas fallback
- **[Tesla (TSLA) page](tesla.html)** — full TradingView advanced chart, symbol/TA/financials widgets, US session card (MEL/SGT), and interactive TradingView data/API guide with copy-to-clipboard scanner builder (also at `/tesla/`)
- Watchlist, positions, and price alerts in `localStorage`
- Currency display: USD / AUD / SGD
- **[TradingView MCP reference](TradingViewMCP/)** — browse all 38 official TradingView MCP tools (category filters + search); linked from the dashboard header
- **[Combined MCP reference](MCP_details/)** — all **145** tools (107 Moomoo + 38 TradingView) with server tabs, read/write filters, full parameter tables, and side-by-side comparison notes

## Default credentials (demo)

| Field    | Value              |
|----------|--------------------|
| Username | `admin`            |
| Password | `StocksAero2026!`  |

> **Security note:** Static GitHub Pages authentication is a casual front-door lock, not server-side security. Anyone can inspect `js/auth-config.js` or bypass checks in browser devtools. Do not rely on this for sensitive portfolios or data.

## Change the password

1. Generate SHA-256 hex digests for your new username and password:

   ```bash
   node -e "const c=require('crypto');console.log('user',c.createHash('sha256').update('YOUR_USER').digest('hex'));console.log('pass',c.createHash('sha256').update('YOUR_PASS').digest('hex'));"
   ```

2. Update `js/auth-config.js`:

   ```javascript
   window.STOCKS_AERO_AUTH = {
     usernameSha256: "<your-username-hash>",
     passwordSha256: "<your-password-hash>",
   };
   ```

3. Commit and push.

## Finnhub API key (optional live data)

1. Register for a free key at [finnhub.io](https://finnhub.io/register).
2. On the dashboard, click **API Settings** and paste the key (stored only in this browser’s `localStorage`).
3. Click **Refresh quotes** — the data bar shows **LIVE DATA** when quotes succeed; otherwise the built-in demo quotes are used.

## Starter watchlist

`NVDA`, `AAPL`, `MSFT`, `AMZN`, `META`, `GOOGL`, `TSLA`, `AVGO`, `SPY`, `QQQ`

## Project layout

```
index.html          Login
dashboard.html      Main dashboard
tesla.html          Tesla (NASDAQ:TSLA) tracking & TradingView API guide
tesla/index.html    Redirect to tesla.html for /tesla/ on GitHub Pages
TradingViewMCP/     TradingView MCP capabilities reference (38 tools)
MCP_details/        Combined Moomoo + TradingView MCP reference (145 tools)
MoomooMCP/          Moomoo MCP capabilities reference (107 tools)
css/styles.css      Dark terminal theme
js/auth-config.js   Credential hashes (documented)
js/auth.js          Session + Web Crypto helpers
js/login.js         Sign-in page logic
js/market-session.js  Tri-clock, US session math, timeline
js/data-service.js  Finnhub + demo fallback
js/watchlist.js     localStorage watchlist/holdings/alerts
js/dashboard-app.js Dashboard UI orchestration
js/tesla-app.js     Tesla page chart controls, session card, API builder
js/tradingview-mcp-tools.js  Generated MCP tool metadata (see scripts/build-mcp-tools-data.mjs)
js/tradingview-mcp-app.js    MCP reference page UI
scripts/build-mcp-tools-data.mjs  Regenerate tools JS from TradingViewMCP/tools-schema.json
scripts/build-mcp-details-data.mjs  Build MCP_details/tools-data.js (run npm run build:mcp-details)
js/mcp-details-app.js      Combined MCP reference UI
tests/              Playwright smoke tests
```

## Local preview

```bash
npx serve .
# open http://localhost:3000
```

## Automated tests

```bash
npm install
npm run test:e2e
```

Tests cover login, redirect guard, sign-out, clocks, currency toggle, watchlist render, chart drawer, Tesla page (navigation, timezone/interval, API builder, copy), and console error checks.

## GitHub Pages publishing

1. Push this repository to `stocks-aero/stocks-aero.github.io` on `main`.
2. In GitHub: **Settings → Pages**
3. **Source:** Deploy from branch
4. **Branch:** `main` / `/ (root)`
5. Save — the site will be available at `https://stocks-aero.github.io`.

## US market session reference (New York time, Mon–Fri)

| Session      | Hours (ET)   |
|--------------|--------------|
| Pre-Market   | 04:00–09:30  |
| Regular      | 09:30–16:00  |
| After-Hours  | 16:00–20:00  |
| Closed       | Weekends + other times |

Session countdowns and calendar entries are shown in both Melbourne and Singapore local time using `Intl.DateTimeFormat` (DST-aware).

## License

MIT — see repository settings for details.