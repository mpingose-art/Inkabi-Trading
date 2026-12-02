export async function handler(event) {
  const symbols = event.queryStringParameters?.symbols || "INTC,MU,NVDA,SNDK,SPCX,ZAR=X,BZ=F";
  const list = symbols.split(",").map(s => s.trim()).filter(Boolean);

  const results = {};
  await Promise.all(
    list.map(async (sym) => {
      try {
        const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(sym)}?interval=1d&range=5d`;
        const res = await fetch(url, {
          headers: { "User-Agent": "Mozilla/5.0" }
        });
        const json = await res.json();
        const meta = json?.chart?.result?.[0]?.meta;
        if (meta?.regularMarketPrice != null) {
          const prev = meta.previousClose ?? meta.chartPreviousClose;
          const pct = meta.regularMarketChangePercent ?? (prev ? ((meta.regularMarketPrice - prev) / prev) * 100 : 0);
          results[sym.toUpperCase()] = {
            symbol: sym.toUpperCase(),
            regularMarketPrice: meta.regularMarketPrice,
            regularMarketPreviousClose: prev,
            regularMarketChangePercent: pct,
            regularMarketDayHigh: meta.regularMarketDayHigh,
            regularMarketDayLow: meta.regularMarketDayLow,
            fiftyTwoWeekHigh: meta.fiftyTwoWeekHigh,
            fiftyTwoWeekLow: meta.fiftyTwoWeekLow,
            regularMarketVolume: meta.regularMarketVolume,
            currency: meta.currency,
            longName: meta.longName || meta.shortName
          };
        }
      } catch (_) {}
    })
  );

  return {
    statusCode: 200,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "public, max-age=30"
    },
    body: JSON.stringify({ quoteResponse: { result: Object.values(results) } })
  };
}
