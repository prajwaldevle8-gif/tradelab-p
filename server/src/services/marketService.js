const SYMBOLS = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT'];
const latest = new Map();

export async function refreshPrices() {
  const response = await fetch('https://data-api.binance.vision/api/v3/ticker/price');
  if (!response.ok) throw new Error(`Binance HTTP ${response.status}`);
  const rows = await response.json();
  const wanted = new Set(SYMBOLS);
  const now = Date.now();
  for (const row of rows) {
    if (wanted.has(row.symbol)) {
      const priceUsd = Number(row.price);
      if (Number.isFinite(priceUsd) && priceUsd > 0) {
        latest.set(row.symbol, { symbol: row.symbol, priceUsd, priceCents: Math.round(priceUsd * 100), updatedAt: now });
      }
    }
  }
  return getPrices();
}

export function getPrices() {
  return SYMBOLS.map((symbol) => latest.get(symbol)).filter(Boolean);
}

export function getPrice(symbol) {
  const item = latest.get(symbol);
  if (!item || Date.now() - item.updatedAt > 15000) {
    const error = new Error('Market price is unavailable or stale');
    error.code = 'PRICE_STALE';
    throw error;
  }
  return item;
}

export function startPricePolling(intervalMs = 5000) {
  let stopped = false;
  const tick = async () => {
    if (stopped) return;
    try { await refreshPrices(); }
    catch (error) { console.error('[market] price refresh failed:', error.message); }
    if (!stopped) timer = setTimeout(tick, intervalMs);
  };
  let timer;
  tick();
  return () => { stopped = true; clearTimeout(timer); };
}
