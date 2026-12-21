import { dateParts, family, timeHeader } from "./metrics.ts";
const labels: Record<string, string> = {
  date: "日期",
  day: "日期",
  "as-of date": "截至日期",
  "week of": "周起始日",
  week: "周",
  month: "月份",
  advancers: "上涨家数",
  decliners: "下跌家数",
  unchanged: "平盘",
  "avg return": "平均涨跌幅",
  "median return": "涨跌幅中位数",
  "avg advancers": "日均上涨家数",
  "avg decliners": "日均下跌家数",
  "avg turnover (regular symbols)": "日均成交额（普通标的）",
  "ew return": "等权收益",
  metric: "指标",
  metrics: "指标",
  coin: "币种",
  symbol: "代码",
  ticker: "代码",
  asset: "标的",
  price: "价格",
  close: "收盘价",
  volume: "成交量",
  turnover: "成交额",
  "total return": "累计收益",
  "interval return": "区间收益",
  "period return": "区间收益",
  "cumulative return": "累计收益",
  return: "收益率",
  returns: "收益率",
  "annualized volatility": "年化波动率",
  "annualised volatility": "年化波动率",
  "ann. volatility": "年化波动率",
  volatility: "波动率",
  "max drawdown": "最大回撤",
  "maximum drawdown": "最大回撤",
  mdd: "最大回撤",
  drawdown: "回撤",
  "turnover change": "成交额变化",
  "pairs up": "上涨交易对",
  "pairs down": "下跌交易对",
  "up ratio": "上涨占比",
};
export function metricLabel(s: string, zh: boolean) {
  const name = s.trim().toLowerCase();
  const period = name.match(
    /^(?:(\d+)[ -]?(?:days?|d)\s+)?(.+?)(?:\s*\((\d+)[ -]?(?:days?|d)\))?$/i,
  );
  const days = period?.[1] || period?.[3];
  const base = period?.[2] ?? name;
  if (!zh)
    return days && Object.hasOwn(labels, base)
      ? days +
          "D " +
          ({
            "ann. volatility": "Ann. Volatility",
            "max drawdown": "Max Drawdown",
            "total return": "Return",
            return: "Return",
          }[base] ?? base)
      : s;
  if (Object.hasOwn(labels, base))
    return (days ? days + "日" : "") + labels[base];
  return s;
}
export function chartLabels(charts: { alt: string }[], zh: boolean) {
  const choices: [RegExp, string, string][] = [
    [/correlat|heat\s*map|相关|热力/i, "Correlation", "相关性"],
    [/drawdown|underwater|回撤/i, "Drawdown", "回撤曲线"],
    [
      /breadth|advancers|decliners|涨跌分布|市场宽度/i,
      "Market Breadth",
      "涨跌分布",
    ],
    [/price.*(?:volume|turnover)|量价|价量/i, "Price & Volume", "量价走势"],
    [/turnover|成交额/i, "Turnover", "成交额"],
    [/volume|成交量/i, "Volume", "成交量"],
    [/volatility|波动率/i, "Volatility", "波动率"],
    [
      /equal.weight|market index|大盘|市场指数|等权指数/i,
      "Market Trend",
      "市场走势",
    ],
    [/normaliz|normalis|rebased|归一|标准化/i, "Indexed Prices", "归一化走势"],
    [/returns?|收益|涨跌幅/i, "Returns", "收益对比"],
    [/price|trend|价格|走势/i, "Price Trend", "价格走势"],
    [/performance|表现/i, "Performance", "表现对比"],
  ];
  const used = new Map<string, number>();
  return charts.map(({ alt }, i) => {
    const match = choices.find(([re]) => re.test(alt));
    const raw = alt
      .replace(/^(?:figure|fig\.?|chart|图表?)\s*\d+\s*[:：.\-]?\s*/i, "")
      .trim();
    const base = match
      ? match[zh ? 2 : 1]
      : raw && raw.length <= 20 && (!zh || /[\u3400-\u9fff]/.test(raw))
        ? raw
        : (zh ? "图表 " : "Chart ") + (i + 1);
    const n = (used.get(base) || 0) + 1;
    used.set(base, n);
    return n === 1 ? base : base + " " + n;
  });
}
const percent = (s: string) => /^[−+\-]?\d+(?:\.\d+)?[%％]$/.test(s);
const num = (s: string) => Number(s.replace(/[,％%]/g, "").replace("−", "-"));
export function displayGrid(grid: string[][], zh: boolean) {
  if (!grid.length) return [];
  const time = timeHeader.test(grid[0][0]);
  return grid.map((row, i) =>
    row.map((v, j) => {
      if (!i) return metricLabel(v, zh);
      if (j) return v.replace(/\s*←\s*(best|worst)$/i, "");
      if (time && zh && /^[a-z]{3,9}\s+\d{1,2}$/i.test(v)) {
        const d = dateParts(v);
        if (d) return d.month + "月" + d.day + "日";
      }
      return time ? v : metricLabel(v, zh);
    }),
  );
}
export function cardGrid(grid: string[][], zh: boolean, crypto: boolean) {
  const result = displayGrid(grid, zh);
  if (grid[0]?.length > 5 && /^(metric[s]?|指标|项目)$/i.test(grid[0][0])) {
    const flipped = result[0].map((_, i) => result.map((row) => row[i]));
    flipped[0][0] = crypto ? (zh ? "币种" : "Coin") : zh ? "代码" : "Symbol";
    return flipped;
  }
  return result;
}
export function takeaway({ grid, lead }, zh: boolean, crypto: boolean) {
  if (!grid.length) return lead;
  const [h, ...rows] = grid;
  const fallback = lead;
  if (!zh && lead) return lead;
  if (zh && /[\u3400-\u9fff]/.test(lead)) return lead;
  if (timeHeader.test(h[0])) {
    const i = h.findIndex((s) => family(s) === "ret");
    const now = rows[0],
      prev = rows[1];
    const v = now[i]?.split(/\s*←/)[0],
      p = prev?.[i]?.split(/\s*←/)[0];
    if (zh && /week|周/i.test(h[0]) && percent(v)) {
      const label = metricLabel(h[i], true);
      const date = displayGrid(grid, true)[1][0];
      return (
        (h[0].toLowerCase() === "week of" ? date + "当周" : "最新一周") +
        "，" +
        label +
        "为 " +
        v +
        (percent(p)
          ? "，" + displayGrid(grid, true)[2][0] + "当周为 " + p
          : "") +
        "。"
      );
    }
    const up = h.findIndex((s) => family(s) === "up"),
      down = h.findIndex((s) => family(s) === "down");
    if (zh && !crypto && up > 0 && down > 0)
      return now[0] + " 上涨 " + now[up] + " 家，下跌 " + now[down] + " 家。";
    if (zh && i > 0 && percent(v))
      return now[0] + " 的" + metricLabel(h[i], true) + "为 " + v + "。";
    return fallback;
  }
  const vertical = rows.find((r) => family(r[0]) === "ret");
  const j = h.findIndex((s) => family(s) === "ret");
  const values = vertical
    ? vertical.slice(1).map((v, i) => ({ v, name: h[i + 1] }))
    : j > 0
      ? rows.map((r) => ({ v: r[j], name: r[0] }))
      : [];
  if (!values.length || !values.every((x) => x.name && percent(x.v)))
    return fallback;
  const field = vertical?.[0] ?? h[j],
    label = metricLabel(field, zh);
  values.sort((a, b) => num(b.v) - num(a.v));
  const first = values[0],
    last = values.at(-1)!;
  if (values.length === 1)
    return zh
      ? first.name + " 的" + label + "为 " + first.v + "。"
      : first.name + " · " + label + " " + first.v + ".";
  if (num(first.v) === num(last.v))
    return zh ? "表中各项" + label + "均为 " + first.v + "。" : fallback;
  if (!zh)
    return (
      label +
      " ranged from " +
      last.v +
      " (" +
      last.name +
      ") to " +
      first.v +
      " (" +
      first.name +
      ")."
    );
  if (num(first.v) < 0) {
    const period = label.match(/^(\d+日)/)?.[1];
    return (
      (period ? "近 " + period.replace("日", " 日") + "，" : "区间内，") +
      "表中" +
      (crypto ? "币种" : "标的") +
      "均下跌。" +
      first.name +
      " 跌幅最小（" +
      first.v.slice(1) +
      "），" +
      last.name +
      " 跌幅最大（" +
      last.v.slice(1) +
      "）。"
    );
  }
  return (
    "表中" +
    label +
    "最高的是 " +
    first.name +
    "（" +
    first.v +
    "），最低的是 " +
    last.name +
    "（" +
    last.v +
    "）。"
  );
}
