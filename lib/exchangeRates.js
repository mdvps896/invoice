// Exchange rates change slowly: cache them in memory for an hour instead of calling
// the external API on every request (this was the biggest cause of slow pages).
const TTL_MS = 60 * 60 * 1000;
const cache = (globalThis.__fxCache ||= { rates: null, at: 0, pending: null });

export async function getExchangeRates(getFallbackRates) {
  if (cache.rates && Date.now() - cache.at < TTL_MS) return cache.rates;
  if (cache.pending) return cache.pending;

  cache.pending = (async () => {
    try {
      const res = await fetch("https://api.exchangerate-api.com/v4/latest/INR", {
        signal: AbortSignal.timeout(3000),
      });
      if (!res.ok) throw new Error("Failed to fetch exchange rates");
      const data = await res.json();
      cache.rates = data.rates;
      cache.at = Date.now();
      return cache.rates;
    } catch (error) {
      console.error("Error fetching exchange rates:", error.message);
      // Prefer the last good rates over hard-coded fallbacks
      return cache.rates || getFallbackRates();
    } finally {
      cache.pending = null;
    }
  })();
  return cache.pending;
}
