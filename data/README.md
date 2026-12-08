# Stocks Aero `data/` — daily refresh files

GitHub Pages serves these JSON files at `https://stocks-aero.github.io/data/<name>.json`. The paper-trading and Beginner pages fetch them with `cache: "no-store"`.

**Daily automation should only commit changes under `data/`** (plus optionally bump `versions.json` when page copy changes). Do not edit HTML, CSS, or JS for routine refreshes.

## `versions.json`

Tracks **page template versions** (one bump per Melbourne calendar day any of the three paper pages changed).

| Field | Type | Notes |
|-------|------|--------|
| `rule` | string | Human-readable versioning rule |
| `pages` | object | Keys: `MoomooPaper`, `TradingViewPaper`, `BeginnerStockLearner` |
| `pages.<key>.versions` | array | Sorted by `version` ascending in source; UI shows newest first |
| `pages.<key>.versions[].version` | number | Monotonic integer per page |
| `pages.<key>.versions[].date` | string | `YYYY-MM-DD` (Melbourne) |
| `pages.<key>.versions[].summary` | string | What changed that day |

## `candle-journal.json`

**Append-only** Chart Coach candle readings for the Beginner Stock Learner page.

| Field | Type | Notes |
|-------|------|--------|
| `description` | string | Documentation |
| `entry_schema` | object | Field reference (not used at runtime) |
| `entries` | array | New readings **appended**; never overwrite or delete |

Each `entries[]` item:

| Field | Type | Notes |
|-------|------|--------|
| `id` | string | Unique, e.g. `2026-12-08-TSLA` |
| `session_date` | string | US session `YYYY-MM-DD` |
| `logged_at_melbourne` | string | ISO 8601 with offset |
| `symbol` | string | e.g. `TSLA`, `NVDA` |
| `timeframe` | string | e.g. `1D` |
| `candle` | string | `bullish` \| `bearish` \| `neutral` |
| `patterns` | string[] | Named patterns (empty = none) |
| `earlier_patterns` | array | `{ "date": "YYYY-MM-DD", "pattern": "..." }` |
| `reading` | string | Plain-English text from Chart Coach |
| `source` | string | Provenance |

## `moomoo-paper.json`

Rendered on `/MoomooPaper/` by `js/paper-pages.js`.

| Field | Type | Notes |
|-------|------|--------|
| `meta.as_of_display` | string | Hero snapshot time (human) |
| `meta.as_of_context` | string | Extra context after snapshot |
| `meta.last_refreshed_iso` | string | ISO 8601 when this file was written |
| `meta.last_refreshed_display` | string | Shown in **Last refreshed:** line |
| `sim_accounts.source` | string | Footnote for account table |
| `sim_accounts.accounts` | array | Paper accounts |
| `sim_accounts.accounts[].label` | string | e.g. `US paper` |
| `sim_accounts.accounts[].account_id` | string \| null | Moomoo sim account id |
| `sim_accounts.accounts[].description` | string \| null | Account type line |
| `sim_accounts.accounts[].cash_total_assets` | string | Display string (not numeric) |
| `sim_accounts.accounts[].max_buying_power` | string | Display string |
| `sim_accounts.accounts[].positions` | string | Display string |
| `sim_accounts.accounts[].orders` | string | Display string |
| `sim_accounts.accounts[].checked_display` | string | When data was read |
| `put_proposals.status_headline` | string | Callout title |
| `put_proposals.status_detail` | string | Callout body |
| `put_proposals.market_context` | string | Paragraph above proposals table |
| `put_proposals.proposals` | array | Wheel put proposals |
| `put_proposals.proposals[].ticker` | string | e.g. `TSLA` |
| `put_proposals.proposals[].title` | string | Row title |
| `put_proposals.proposals[].instrument_code` | string | Moomoo option code |
| `put_proposals.proposals[].strike` | number | Strike |
| `put_proposals.proposals[].expiry` | string | `YYYY-MM-DD` |
| `put_proposals.proposals[].expiry_display` | string | Human expiry |
| `put_proposals.proposals[].limit_mid` | string | Limit price |
| `put_proposals.proposals[].premium` | string | Total premium |
| `put_proposals.proposals[].delta` | string | Display delta |
| `put_proposals.proposals[].iv` | string | Implied vol |
| `put_proposals.proposals[].cash_needed` | string | Collateral |
| `put_proposals.proposals[].breakeven` | string | |
| `put_proposals.proposals[].buy_back_50` | string | 50% profit target |
| `put_proposals.proposals[].stop_15_below_strike` | string | Stop level |
| `put_proposals.proposals[].status` | string | e.g. `proposed` |
| `put_proposals.combined_summary` | string | May start with `Both together:` |
| `put_proposals.alternatives` | array | Safer strikes |
| `put_proposals.caveats` | array | `{ "lead": "…", "text": "…" }` or string |
| `put_proposals.sources` | string | Source line |
| `journal.path` | string | Journal file path |
| `journal.summary` | string | Unused by UI (summary built from fields) |
| `journal.trade_count` | number | Logged trades |
| `journal.columns` | string | CSV column list |

## `tradingview-paper.json`

Rendered on `/TradingViewPaper/` by `js/paper-pages.js`.

| Field | Type | Notes |
|-------|------|--------|
| `meta` | object | Same shape as `moomoo-paper.json` `meta` |
| `alerts.source` | string | Footnote |
| `alerts.items` | array | Price alerts |
| `alerts.items[].symbol` | string | |
| `alerts.items[].name` | string | Alert name |
| `alerts.items[].strike` | number | |
| `alerts.items[].condition` | string | e.g. `cross down` |
| `alerts.items[].status` | string | `active_fired` \| `active_not_fired` |
| `alerts.items[].fired_at_display` | string | Melbourne time or `—` |
| `alerts.items[].expires_display` | string | |
| `alerts.items[].why` | string | Rationale |
| `screener.run_display` | string | Injected into intro |
| `screener.total_count` | number | |
| `screener.price_date_note` | string | |
| `screener.top` | array | Top rows (symbol, company, close_usd, day_change, rsi, cash_one_put) |
| `screener.footnote` | string | |
| `pine_script` | object | Saved script status, AAPL test table, TSLA/NVDA notes |
| `pine_script.aapl_test_pairs` | array | `{ date_left, pattern_left, date_right, pattern_right }` |
| `pine_script.symbol_notes` | array | `{ symbol, text }` |
| `next_steps` | array | `{ emphasis, text }` for ordered list |

## Refresh checklist

1. Update `meta.last_refreshed_iso` and `meta.last_refreshed_display` (and `as_of_*` when the snapshot moment changes).
2. Replace only the sections that changed; keep valid JSON (no trailing commas).
3. For new candle readings, append to `candle-journal.json` with a new `id`.
4. If any page **content** changed on a new Melbourne day, append a version row in `versions.json` for that page key.
5. Validate JSON (`jq . file.json`) before push.

## Failure behaviour

If a file is missing or invalid, the page shows **Data unavailable** in that section and does not show empty or zero placeholders for missing numbers.