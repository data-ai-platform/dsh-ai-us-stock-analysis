// Range labels are calendar windows ending on the last observed session.
export function windows(dates: string[], crypto: boolean) {
  const end = new Date(dates.at(-1)!);
  const ranges: [string, string][] = [];
  if (crypto)
    ranges.push([
      "7D",
      new Date(+end - 6 * 86400000).toISOString().slice(0, 10),
    ]);
  for (const months of [1, 3, 6, 12]) {
    const start = new Date(
      Date.UTC(end.getUTCFullYear(), end.getUTCMonth() - months, 1),
    );
    const max = new Date(
      Date.UTC(start.getUTCFullYear(), start.getUTCMonth() + 1, 0),
    ).getUTCDate();
    start.setUTCDate(Math.min(max, end.getUTCDate()) + 1);
    ranges.push([
      months === 12 ? "1Y" : months + "M",
      start.toISOString().slice(0, 10),
    ]);
  }
  return ranges.flatMap(([name, first]) => {
    const i = dates.findIndex((d) => d >= first);
    return i > 0 && i < dates.length - 1
      ? [[dates.length - i, name] as const]
      : [];
  });
}
export function levelsFrom(tables: string[][][]) {
  const levels: { side: string; price: number; basis: string }[] = [];
  for (const table of tables) {
    for (const [key, value, basis] of table.slice(1)) {
      const label = key
        ?.trim()
        .match(/^(支撑|压力|阻力|support|resistance)(?:位)?\s*1?$/i);
      if (!label || !basis || !value || /domm?ery|https?:|[<>]/i.test(basis))
        continue;
      const price = Number(
        value
          .trim()
          .replace(/^\$/, "")
          .replace(/(\d),(?=\d{3}\b)/g, "$1"),
      );
      if (!(price > 0 && Number.isFinite(price))) continue;
      const side = /支撑|support/i.test(label[1]) ? "support" : "resistance";
      if (!levels.some((l) => l.side === side))
        levels.push({ side, price, basis: basis.slice(0, 84) });
    }
    if (levels.length) break;
  }
  return levels;
}
const labels: Record<string, string> = {
  NVDA: "NVIDIA",
  TSLA: "Tesla",
  GOOGL: "Alphabet A",
  GOOG: "Alphabet C",
  AAPL: "Apple",
  MSFT: "Microsoft",
  AMZN: "Amazon",
  META: "Meta Platforms",
  AMD: "AMD",
  NFLX: "Netflix",
  AVGO: "Broadcom",
  INTC: "Intel",
  COIN: "Coinbase",
  JPM: "JPMorgan Chase",
  PLTR: "Palantir",
  MSTR: "Strategy",
};
const coins: Record<string, string> = {
  BTC: "Bitcoin",
  ETH: "Ethereum",
  SOL: "Solana",
  BNB: "BNB",
  DOGE: "Dogecoin",
  XRP: "XRP",
  ADA: "Cardano",
};
export function identity(symbol: string, crypto: boolean) {
  const match =
    crypto && symbol.match(/^([A-Z0-9]+?)[/_-]?(USDT|USDC|FDUSD|USD|BTC|ETH)$/);
  const code = match ? match[1] : symbol;
  const currency = match ? match[2] : crypto ? "" : "USD";
  const badge: Record<string, string> = { BTC: "₿", ETH: "♦", SOL: "≋" };
  const color: Record<string, string> = {
    BTC: "#bc6404",
    ETH: "#5367ce",
    SOL: "#7355bd",
    TSLA: "#c13040",
    NVDA: "#42790f",
  };
  return {
    code,
    currency,
    symbol: match ? code + "/" + currency : symbol,
    name: (crypto ? coins : labels)[code],
    mark: crypto ? badge[code] || code.slice(0, 2) : code.slice(0, 1),
    color: color[code] || "#166862",
  };
}
export function comparative(
  lines: { name: string; close: number[] }[],
  zh: boolean,
) {
  const stats = lines.map(({ name, close }) => {
    let high = close[0],
      dd = 0;
    for (const v of close) {
      high = Math.max(high, v);
      dd = Math.min(dd, (v / high - 1) * 100);
    }
    return { name, dd, ret: (close.at(-1)! / close[0] - 1) * 100 };
  });
  const fmt = (n: number) => n.toFixed(2) + "%";
  const winner = (key: "dd" | "ret") => {
    const best = Math.max(...stats.map((s) => s[key]));
    return (
      stats
        .filter((s) => fmt(s[key]) === fmt(best))
        .map((s) => s.name)
        .join(" / ") +
      " (" +
      fmt(best) +
      ")"
    );
  };
  return zh
    ? "按首末收盘价计算，区间收益最高的是 " +
        winner("ret") +
        "，最大回撤最浅的是 " +
        winner("dd") +
        "。"
    : "Highest close-to-close return: " +
        winner("ret") +
        ". Shallowest drawdown: " +
        winner("dd") +
        ".";
}
