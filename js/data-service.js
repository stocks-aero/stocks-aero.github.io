/**
 * Market data: Finnhub live mode + realistic demo fallback
 */
(function (global) {
  const STORAGE_KEY = "stocksAeroFinnhubKey";
  const CURRENCY_KEY = "stocksAeroCurrency";

  const STARTER = [
    { symbol: "NVDA", name: "NVIDIA Corp", sector: "tech" },
    { symbol: "AAPL", name: "Apple Inc", sector: "tech" },
    { symbol: "MSFT", name: "Microsoft Corp", sector: "tech" },
    { symbol: "AMZN", name: "Amazon.com Inc", sector: "tech" },
    { symbol: "META", name: "Meta Platforms", sector: "tech" },
    { symbol: "GOOGL", name: "Alphabet Inc", sector: "tech" },
    { symbol: "TSLA", name: "Tesla Inc", sector: "tech" },
    { symbol: "AVGO", name: "Broadcom Inc", sector: "tech" },
    { symbol: "SPY", name: "SPDR S&P 500 ETF", sector: "etf" },
    { symbol: "QQQ", name: "Invesco QQQ Trust", sector: "etf" },
  ];

  const DEMO_QUOTES = {
    NVDA: { c: 138.25, d: 2.84, dp: 2.1, h: 139.5, l: 134.2, o: 135.1, pc: 135.41, v: 48e6 },
    AAPL: { c: 228.4, d: -1.2, dp: -0.52, h: 230.1, l: 227.3, o: 229.5, pc: 229.6, v: 52e6 },
    MSFT: { c: 445.8, d: 3.1, dp: 0.7, h: 448, l: 441, o: 442.5, pc: 442.7, v: 22e6 },
    AMZN: { c: 214.5, d: 1.85, dp: 0.87, h: 216, l: 211.8, o: 212.9, pc: 212.65, v: 38e6 },
    META: { c: 612.3, d: -4.2, dp: -0.68, h: 620, l: 608, o: 618, pc: 616.5, v: 14e6 },
    GOOGL: { c: 178.9, d: 0.95, dp: 0.53, h: 180.2, l: 177.1, o: 178, pc: 177.95, v: 28e6 },
    TSLA: { c: 352.1, d: 8.4, dp: 2.45, h: 358, l: 342, o: 345, pc: 343.7, v: 95e6 },
    AVGO: { c: 168.2, d: -0.6, dp: -0.35, h: 170, l: 166.5, o: 168.5, pc: 168.8, v: 18e6 },
    SPY: { c: 598.5, d: 1.1, dp: 0.18, h: 600.2, l: 595.8, o: 597, pc: 597.4, v: 68e6 },
    QQQ: { c: 518.2, d: 2.3, dp: 0.45, h: 520, l: 514, o: 515.5, pc: 515.9, v: 42e6 },
  };

  const INDICES = {
    SP500: { label: "S&P 500", value: 5985.2, change: 0.22 },
    NASDAQ: { label: "NASDAQ 100", value: 21420, change: 0.41 },
    DOW: { label: "Dow Jones", value: 44780, change: -0.08 },
    VIX: { label: "VIX", value: 14.85, change: -2.1 },
    US10Y: { label: "US 10Y", value: 4.28, change: 0.5, suffix: "%" },
    USDAUD: { label: "USD/AUD", value: 1.542, change: 0.12 },
    USDSGD: { label: "USD/SGD", value: 1.342, change: -0.05 },
  };

  let lastUpdated = null;

  function getApiKey() {
    return localStorage.getItem(STORAGE_KEY) || "";
  }

  function setApiKey(key) {
    if (key) localStorage.setItem(STORAGE_KEY, key.trim());
    else localStorage.removeItem(STORAGE_KEY);
  }

  function isLive() {
    return !!getApiKey();
  }

  function getCurrency() {
    return localStorage.getItem(CURRENCY_KEY) || "USD";
  }

  function setCurrency(c) {
    localStorage.setItem(CURRENCY_KEY, c);
  }

  async function fetchQuote(symbol) {
    const key = getApiKey();
    if (!key) return { ...DEMO_QUOTES[symbol], mode: "demo" };
    try {
      const url = `https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(symbol)}&token=${encodeURIComponent(key)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("quote failed");
      const data = await res.json();
      return { ...data, mode: "live" };
    } catch {
      return { ...DEMO_QUOTES[symbol], mode: "demo" };
    }
  }

  async function fetchAllQuotes(symbols) {
    const results = {};
    let liveCount = 0;
    for (const s of symbols) {
      const q = await fetchQuote(s);
      results[s] = q;
      if (q.mode === "live") liveCount++;
    }
    lastUpdated = new Date();
    return { quotes: results, liveCount };
  }

  async function fetchNews(symbol) {
    const key = getApiKey();
    const today = new Date();
    const from = new Date(today.getTime() - 7 * 86400000).toISOString().slice(0, 10);
    const to = today.toISOString().slice(0, 10);
    if (key) {
      try {
        const url = `https://finnhub.io/api/v1/company-news?symbol=${encodeURIComponent(symbol)}&from=${from}&to=${to}&token=${encodeURIComponent(key)}`;
        const res = await fetch(url);
        if (res.ok) {
          const items = await res.json();
          return items.slice(0, 8).map((n) => ({
            headline: n.headline,
            source: n.source,
            datetime: n.datetime * 1000,
            symbol,
          }));
        }
      } catch { /* fallback */ }
    }
    return SAMPLE_NEWS.filter((n) => !symbol || n.symbol === symbol || symbol === "ALL").slice(0, 6);
  }

  const SAMPLE_NEWS = [
    { headline: "Fed officials signal patience on rate cuts amid sticky inflation", source: "Reuters", symbol: "ALL", datetime: Date.now() - 3600000 },
    { headline: "NVIDIA supply chain partners lift guidance on AI datacenter demand", source: "Bloomberg", symbol: "NVDA", datetime: Date.now() - 7200000 },
    { headline: "Apple services revenue hits new record in fiscal Q4", source: "CNBC", symbol: "AAPL", datetime: Date.now() - 10800000 },
    { headline: "Magnificent Seven ETFs see inflows as tech leads weekly gains", source: "MarketWatch", symbol: "QQQ", datetime: Date.now() - 14400000 },
    { headline: "Tesla deliveries beat Street estimates; margin focus into 2026", source: "WSJ", symbol: "TSLA", datetime: Date.now() - 18000000 },
    { headline: "US CPI preview: economists expect modest core acceleration", source: "FT", symbol: "ALL", datetime: Date.now() - 21600000 },
  ];

  const EARNINGS = [
    { ticker: "NVDA", when: "AMC", date: "2025-02-26T21:30:00Z" },
    { ticker: "AAPL", when: "AMC", date: "2025-01-30T22:00:00Z" },
    { ticker: "MSFT", when: "AMC", date: "2025-01-29T22:05:00Z" },
    { ticker: "AMZN", when: "AMC", date: "2025-02-06T22:00:00Z" },
  ];

  const MACRO = [
    { title: "FOMC Rate Decision", date: "2025-01-29T19:00:00Z" },
    { title: "US CPI (Jan)", date: "2025-02-12T13:30:00Z" },
    { title: "US Nonfarm Payrolls", date: "2025-02-07T13:30:00Z" },
    { title: "PCE Price Index", date: "2025-02-28T15:00:00Z" },
  ];

  const FX_RATES = { USD: 1, AUD: 1.542, SGD: 1.342 };

  function convertUsd(amount, currency) {
    const rate = FX_RATES[currency] || 1;
    if (currency === "USD") return amount;
    return amount * rate;
  }

  function getLastUpdated() {
    return lastUpdated;
  }

  global.StocksAeroData = {
    STARTER,
    DEMO_QUOTES,
    INDICES,
    getApiKey,
    setApiKey,
    isLive,
    getCurrency,
    setCurrency,
    fetchAllQuotes,
    fetchNews,
    EARNINGS,
    MACRO,
    convertUsd,
    FX_RATES,
    getLastUpdated,
    SAMPLE_NEWS,
  };
})(window);