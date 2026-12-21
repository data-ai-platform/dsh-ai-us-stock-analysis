const months = "jan feb mar apr may jun jul aug sep oct nov dec".split(" ");
export function dateParts(label: string) {
  const value = label.trim().toLowerCase();
  const numeric = value.match(
    /^(?:(20\d\d)[-/.年])?(\d{1,2})[-/.月](\d{1,2})(?:日|\b|$)/,
  );
  const named = value.match(
    /^([a-z]{3})[a-z]*\.?\s+(\d{1,2})\b(?:,?\s+(20\d\d))?/,
  );
  const month = numeric
    ? Number(numeric[2])
    : named
      ? months.indexOf(named[1]) + 1
      : 0;
  const day = Number(numeric?.[3] ?? named?.[2] ?? 0);
  const year = Number(numeric?.[1] ?? named?.[3] ?? 0);
  if (month >= 1 && month <= 12 && day >= 1 && day <= 31)
    return { month, day, year };
}
export function chronological(label: string, end?: string) {
  const d = dateParts(label),
    anchor = dateParts(end || "");
  if (d) {
    const md = d.month * 100 + d.day;
    const year =
      d.year ||
      (anchor ? anchor.year - Number(md > anchor.month * 100 + anchor.day) : 0);
    return year * 10000 + md;
  }
  const week = label.match(
    /^(?:(20\d\d)[- ])?(?:W(?:eek)?\s*|第)(\d{1,2})周?$/i,
  );
  if (week) return Number(week[1] || 0) * 100 + Number(week[2]);
  const m = label.match(/^(20\d\d)[-/.年](\d{1,2})月?$/);
  if (m) return Number(m[1]) * 100 + Number(m[2]);
  const month = months.indexOf(label.trim().slice(0, 3).toLowerCase()) + 1;
  if (month)
    return (
      (anchor ? anchor.year - Number(month > anchor.month) : 0) * 100 + month
    );
}
export const timeHeader =
  /^(?:as[- ]of date|date|day|week(?: of| starting)?|month|time|日期|交易日|时间|周次|周起始日|周一|周度|月份|月|周)(?:\s*[(（].*)?$/i;
export function family(s: string) {
  if (
    /\b(date[s]?|window|methodology|peak|trough|ratio of)\b|日期|时间|起止|口径/i.test(
      s,
    )
  )
    return "";
  if (/max(?:imum)?[ .-]*drawdown|\bmdd\b|最大回撤/i.test(s)) return "dd";
  if (/volatility|annual(?:ized|ised)?\s+vol\b|波动率/i.test(s)) return "vol";
  if (/\breturns?\b|涨跌幅|收益率?|回报|\bROI\b/i.test(s)) return "ret";
  if (/advancers|上涨|pairs up/i.test(s)) return "up";
  if (/decliners|下跌|pairs down/i.test(s)) return "down";
  if (/unchanged|平盘/i.test(s)) return "flat";
  if (/close|price|收盘|价格/i.test(s)) return "price";
  if (/volume|turnover|成交|换手/i.test(s)) return "volume";
  if (/drawdown|回撤|correlation|change|sharpe|相关|夏普|涨跌/i.test(s))
    return "other";
  return "";
}
export function priority(s: string) {
  switch (family(s)) {
    case "ret":
      return /total|cumulative|interval|period|累计|区间/i.test(s)
        ? 10
        : /last|最近|近\d/i.test(s)
          ? 4
          : 8;
    case "vol":
      return 7;
    case "dd":
      return 6;
    case "up":
    case "down":
      return 5;
    case "flat":
    case "price":
      return 3;
    case "volume":
    case "other":
      return 2;
    default:
      return 0;
  }
}
