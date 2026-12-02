/**
 * Watchlist, holdings, alerts — localStorage persistence
 */
(function (global) {
  const WL_KEY = "stocksAeroWatchlist";

  function defaultRow(meta) {
    return {
      symbol: meta.symbol,
      name: meta.name,
      sector: meta.sector || "tech",
      shares: 0,
      avgCost: 0,
      alertAbove: null,
      alertBelow: null,
      alertTriggered: false,
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(WL_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length) return parsed;
      }
    } catch { /* ignore */ }
    return global.StocksAeroData.STARTER.map(defaultRow);
  }

  function save(rows) {
    localStorage.setItem(WL_KEY, JSON.stringify(rows));
  }

  function addTicker(symbol, name, sector) {
    const rows = load();
    const sym = symbol.toUpperCase();
    if (rows.some((r) => r.symbol === sym)) return false;
    rows.push(defaultRow({ symbol: sym, name: name || sym, sector: sector || "tech" }));
    save(rows);
    return true;
  }

  function removeTicker(symbol) {
    const rows = load().filter((r) => r.symbol !== symbol);
    save(rows);
  }

  function updateRow(symbol, patch) {
    const rows = load().map((r) =>
      r.symbol === symbol ? { ...r, ...patch } : r
    );
    save(rows);
  }

  function checkAlerts(symbol, price) {
    const rows = load();
    const row = rows.find((r) => r.symbol === symbol);
    if (!row) return null;
    let triggered = false;
    if (row.alertAbove != null && price >= row.alertAbove) triggered = true;
    if (row.alertBelow != null && price <= row.alertBelow) triggered = true;
    if (triggered && !row.alertTriggered) {
      updateRow(symbol, { alertTriggered: true });
      return { symbol, price, row };
    }
    return null;
  }

  global.StocksAeroWatchlist = {
    load,
    save,
    addTicker,
    removeTicker,
    updateRow,
    checkAlerts,
  };
})(window);