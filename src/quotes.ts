export function quoteOnly(q: string) {
  q = q.replace(
    /(?:dsh[-_ ])?ai[-_ ](?:us[-_ ]stock|crypto)[-_ ]analysis/gi,
    " ",
  );
  if (
    /分析|比较|对比|回撤|预测|展望|为什么|原因|风险|报告|波动率|相关性|建议|买卖|支撑|压力|排名|收益|未来|怎么看|策略|解读|dashboard|analy[sz]|compar|\bvs\b|risk|explain|outlook|why|forecast|predict|report|return|volatility|correlat|drawdown|strategy|support|resistance/i.test(
      q,
    )
  )
    return false;
  return /行情|[日周月]线|[日周月]K|K\s*线|蜡烛|走势|均线|收盘价|股价|币价|成交量|\b(price|chart|candles?|candlesticks?|ohlcv|quotes?|volume|rsi|macd|kdj|ema|ma)\b/i.test(
    q,
  );
}
export function quoteRequest(
  crypto: boolean,
  light: boolean,
  prefix: string,
  search = false,
) {
  const fields = crypto
    ? "symbol,date,open,high,low,close,volume,quote_asset_volume,taker_buy_quote_asset_volume from Binance spot daily bars (UTC). Use one quote currency and venue."
    : "symbol,timeline_date,price_open,price_high,price_low,price_close,volume_1d from the adjusted daily table. All four prices must be corporate-action adjusted on the same basis. If unavailable, use symbol,timeline_date,adjusted_close_price.";
  return (
    (search
      ? "For price data use the selected table. Select "
      : "Only use the selected dataset. No web search or search_extra_knowledge. For price requests select ") +
    fields +
    " Include symbol even for one instrument in SQL. Use complete sessions only and the requested period (default last 180 sessions, max 5000 rows total). Return ISO dates, numeric values, no invented data. Use one row per symbol and day. Check each symbol has the requested number of distinct dates, or state the shortfall. Save the result promptly as " +
    prefix +
    "daily.csv with these exact columns. The client renders candles and volume. Do not repeat these plots. " +
    (light
      ? "Quote only. One query plus export, no dashboard, research, plots or extra files. Finish with the latest dated close and change, units and any missing data."
      : "Lead with key findings, quantify risk when relevant, distinguish scenarios from facts and state limitations. Stop on unavailable data without repeated attempts. ")
  );
}
export type Bar = {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
  amount?: number;
  buy?: number;
};
export function aggregate(bars: Bar[], period: string) {
  if (period === "D") return bars;
  const result: Bar[] = [];
  let last = "";
  for (const b of bars) {
    const key =
      period === "M"
        ? new Date(b.timestamp).toISOString().slice(0, 7)
        : String(Math.floor((b.timestamp / 86400000 + 3) / 7));
    if (key !== last) {
      result.push({ ...b });
      last = key;
      continue;
    }
    const a = result[result.length - 1];
    a.high = Math.max(a.high, b.high);
    a.low = Math.min(a.low, b.low);
    a.close = b.close;
    a.timestamp = b.timestamp;
    a.volume += b.volume;
    for (const k of ["amount", "buy"] as const)
      a[k] = a[k] != null && b[k] != null ? a[k] + b[k] : undefined;
  }
  return result;
}
