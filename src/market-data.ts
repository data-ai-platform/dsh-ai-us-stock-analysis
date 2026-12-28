type Row = Record<string, unknown>;
const label = (v: unknown) =>
  String(v ?? "")
    .trim()
    .toUpperCase();
const ticker = (v: unknown) => /^[A-Z0-9][A-Z0-9./_-]{0,20}$/.test(label(v));
const number = (v: unknown) =>
  v != null &&
  /^[-+]?\d+([.]\d+)?([eE][+-]?\d+)?$/.test(String(v).trim()) &&
  Number.isFinite(Number(v))
    ? Number(v)
    : null;
function date(v: unknown) {
  const d =
    v instanceof Date
      ? v.toISOString().slice(0, 10)
      : String(v ?? "")
          .trim()
          .replace(/(?:T| )00:00:00(?:[.]0+)?(?:Z|[+]00:00)?$/, "")
          .replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
  return /^\d{4}-\d{2}-\d{2}$/.test(d) &&
    Number.isFinite(Date.parse(d)) &&
    new Date(d).toISOString().startsWith(d)
    ? d
    : null;
}
export function prices(rows: Row[], crypto: boolean) {
  const grouped = new Map<
    string,
    Map<string, { price: number; volume: number | null; candle?: number[] }>
  >();
  for (const r of rows) {
    const day = date(r.timeline_date ?? r.date ?? r.trade_date);
    const symbol = label(r.symbol ?? r.ticker);
    const price = number(
      crypto
        ? r.close
        : (r.price_close ??
            r.adjusted_close_price ??
            r.adjusted_close ??
            r.adj_close),
    );
    const volume = number(r.quote_asset_volume);
    if (!day || !ticker(symbol) || price === null || price <= 0) return;
    if (!grouped.has(symbol)) grouped.set(symbol, new Map());
    const map = grouped.get(symbol)!;
    if (map.has(day) || grouped.size > 10) return;
    // Traded units are separate from quote turnover. Never infer missing OHLC.
    const open = number(crypto ? r.open : r.price_open),
      high = number(crypto ? r.high : r.price_high),
      low = number(crypto ? r.low : r.price_low);
    const units = number(crypto ? r.volume : r.volume_1d);
    const buy = number(r.taker_buy_quote_asset_volume);
    const candle =
      (crypto || r.price_close != null) &&
      open != null &&
      high != null &&
      low != null &&
      units != null &&
      units >= 0 &&
      low > 0 &&
      low <= Math.min(open, price) &&
      high >= Math.max(open, price)
        ? [
            open,
            high,
            low,
            units,
            ...(crypto &&
            buy != null &&
            volume != null &&
            buy >= 0 &&
            buy <= volume
              ? [buy]
              : []),
          ]
        : undefined;
    map.set(day, {
      candle,
      price,
      volume: volume !== null && volume >= 0 ? volume : null,
    });
  }
  const symbols = Array.from(grouped.keys()).sort();
  if (!symbols.length) return;
  if (crypto) {
    const venues = new Set(rows.map((r) => label(r.exchange ?? r.venue)));
    const quotes = new Set(
      rows.map((r) =>
        label(
          r.quote_asset ??
            r.quote_currency ??
            label(r.symbol).match(/(USDT|USDC|BUSD|USD|BTC|ETH|EUR)$/)?.[0],
        ),
      ),
    );
    if (venues.size > 1 || quotes.size > 1) return;
  }
  const dates = Array.from(grouped.get(symbols[0])!.keys())
    .filter((d) => symbols.every((s) => grouped.get(s)!.has(d)))
    .sort();
  if (dates.length < 2 || dates.length * symbols.length > 5000) return;
  const lines = symbols.map((name) => {
    const points = dates.map((d) => grouped.get(name)!.get(d)!);
    const close = points.map((p) => p.price);
    return {
      name,
      close,
      ...(points.every((p) => p.candle)
        ? { candles: points.map((p) => p.candle!) }
        : {}),
      ...(crypto && points.every((p) => p.volume != null)
        ? { volume: points.map((p) => p.volume!) }
        : {}),
    };
  });
  return { dates, lines };
}
export function metrics(rows: Row[]) {
  if (!rows.length || rows.length > 10) return;
  const symbols = rows.map((r) => label(r.symbol ?? r.ticker));
  if (!symbols.every(ticker) || new Set(symbols).size !== rows.length) return;
  const fields = [
    [
      "Return",
      "interval_return_pct",
      "period_return_pct",
      "cumulative_return_pct",
      "return_pct",
    ],
    [
      "Annualized volatility",
      "annualized_volatility_pct",
      "ann_volatility_pct",
      "annualized_vol_pct",
    ],
    ["Max drawdown", "max_drawdown_pct", "maximum_drawdown_pct"],
  ];
  const cols = fields
    .map(([name, ...aliases]) => [
      name,
      aliases.find((k) => rows.every((r) => number(r[k]) !== null)),
    ])
    .filter((c) => c[1]);
  if (!cols.length) return;
  return [
    ["Symbol", ...cols.map((c) => c[0]!)],
    ...rows.map((r, i) => [
      symbols[i],
      ...cols.map(([name, key]) => {
        const v = Number(r[key!]);
        return (name === "Return" && v > 0 ? "+" : "") + v.toFixed(2) + "%";
      }),
    ]),
  ];
}
export function correlation(rows: Row[]) {
  const names = rows.map((r) => label(r.symbol));
  if (
    names.length < 2 ||
    names.length > 10 ||
    !names.every(ticker) ||
    new Set(names).size !== names.length
  )
    return;
  const data = rows.map((r) => names.map((n) => number(r[n])));
  if (
    !data.every((r, i) =>
      r.every(
        (x, j) =>
          x !== null &&
          Math.abs(x) <= 1 &&
          (i === j ? x === 1 : x === data[j][i]),
      ),
    )
  )
    return;
  return { names, data };
}
export function parseCsv(text: string): Row[] {
  const lines = text
    .replace(/^\uFEFF/, "")
    .trim()
    .split(/\r?\n/);
  if (lines.length < 2 || lines.length > 5001) return [];
  const split = (line: string) =>
    line.split(",").map((x) => x.trim().replace(/^"([^"]*)"$/, "$1"));
  const header = split(lines.shift()!);
  if (header.length > 80 || new Set(header).size !== header.length) return [];
  return lines.map((line) => {
    const cells = split(line);
    if (cells.length !== header.length) throw Error("CSV shape");
    return Object.fromEntries(header.map((k, i) => [k, cells[i]]));
  });
}
export type Preview = {
  market?: ReturnType<typeof prices>;
  grid?: string[][];
  matrix?: ReturnType<typeof correlation>;
  fileCount?: number;
};
export function assemble(tables: Row[][], crypto: boolean): Preview {
  const candidates = tables.map((t) => prices(t, crypto)).filter(Boolean);
  const market =
    candidates.find((m) => m?.lines.every((l) => l.candles)) ?? candidates[0];
  const aligned = (names: string[]) =>
    !market ||
    (market.lines.length === names.length &&
      market.lines.every((l) => names.includes(l.name)));
  const grid = tables
    .map(metrics)
    .find((g) => g && aligned(g.slice(1).map((row) => row[0])));
  const matrix = tables.map(correlation).find((m) => m && aligned(m.names));
  return {
    ...(market && { market }),
    ...(grid && { grid }),
    ...(matrix && { matrix }),
  };
}
