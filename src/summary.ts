import { unified } from "unified";
import parse from "remark-parse";
import gfm from "remark-gfm";

const markdown = unified().use(parse).use(gfm);
const metric =
  /return|drawdown|volatility|change|close|correlation|price|volume|sharpe|advancers|decliners|涨跌|收益|回报|回撤|波动|相关|收盘|价格|成交|夏普|上涨|下跌/i;
const primary =
  /return|drawdown|volatility|change|advancers|decliners|涨跌|收益|回报|回撤|波动|上涨|下跌/i;
const ignore = /date|window|period|日期|时间|区间起止|起止日/i;
const short = (s: string, max: number) =>
  s.length <= max
    ? s
    : s
        .slice(0, max - 1)
        .replace(/\s+\S*$/, "")
        .slice(0, max - 1) + "…";
function plain(n: any): string {
  if (
    ["html", "image", "imageReference", "code", "definition"].includes(n.type)
  )
    return "";
  return (n.value ?? n.children?.map(plain).join("") ?? "")
    .replace(/https?:\/\/\S+/gi, "")
    .replace(/\s+/g, " ");
}
function safe(url: string) {
  try {
    const u = new URL(url);
    return (
      [
        "https://domery.ai",
        "https://dola-singapore-1258344701.cos.ap-singapore.myqcloud.com",
      ].includes(u.origin) &&
      !u.username &&
      !u.password &&
      /\.(png|jpe?g|webp)$/i.test(u.pathname)
    );
  } catch {
    return false;
  }
}
function compact(table: string[][]) {
  const [head, ...rows] = table;
  if (!rows.length || head.length < 2) return;
  const latest =
    /^(date|day|日期|交易日|时间)$/i.test(head[0]) &&
    rows.every((r) => /^\d{1,4}[-/.年]\d{1,2}/.test(r[0]));
  const rank = (s: string) =>
    ignore.test(s) ? 0 : primary.test(s) ? 3 : metric.test(s) ? 2 : 0;
  const ranked = (arr: string[]) =>
    arr
      .map((s, i) => ({ score: rank(s), i }))
      .filter((x) => x.score)
      .sort((a, b) => b.score - a.score)
      .map((x) => x.i);
  const horizontal = ranked(head.slice(1)).map((i) => i + 1);
  const vertical = ranked(rows.map((r) => r[0]));
  if (latest && horizontal.length) {
    const ordered = rows
      .slice()
      .sort((a, b) => a[0].localeCompare(b[0], "en", { numeric: true }));
    const last = ordered.at(-1)!;
    return {
      score: 9,
      grid: [
        ["Date", ...horizontal.slice(0, 4).map((i) => head[i])],
        [last[0], ...horizontal.slice(0, 4).map((i) => last[i] ?? "")],
      ],
    };
  }
  if (vertical.length >= horizontal.length && vertical.length) {
    const selected = vertical.slice(0, 3);
    return {
      score:
        Math.max(...selected.map((i) => rank(rows[i][0]))) +
        selected.length +
        (selected.some((i) => /drawdown|回撤/i.test(rows[i][0])) ? 4 : 0),
      grid: [head, ...selected.map((i) => rows[i])].map((r) => r.slice(0, 6)),
    };
  }
  if (horizontal.length) {
    const cols = [0, ...horizontal.slice(0, 3)];
    return {
      score: rank(head[horizontal[0]]) + Math.min(horizontal.length, 3),
      grid: table.slice(0, 6).map((r) => cols.map((i) => r[i] ?? "")),
    };
  }
  if (
    !head[0] ||
    /detail|value|详情|说明/i.test(head[1]) ||
    !rows.some((r) => r.slice(1).some((c) => /\d/.test(c)))
  )
    return;
  return { score: 1, grid: table.slice(0, 4).map((r) => r.slice(0, 5)) };
}
export function summarize(text: string) {
  const root = markdown.parse(text);
  const charts: { src: string; alt: string }[] = [];
  const lines: { value: string; score: number }[] = [];
  let title = "",
    section = "",
    dates = "",
    best: ReturnType<typeof compact>;
  function visit(n: any) {
    if (
      n.type === "image" &&
      safe(n.url) &&
      !charts.some((c) => c.src === n.url) &&
      charts.length < 8
    )
      charts.push({ src: n.url, alt: short(n.alt || "", 70) });
    if (n.type === "heading") {
      section = plain(n).trim();
      if (!title && n.depth === 1) title = short(section, 96);
    }
    if (n.type === "paragraph") {
      const value = plain(n).trim();
      if (
        value.length > 5 &&
        !/^(all analysis|here (is|are)|analysis (is )?complete|以下是|分析已完成|报告如下)/i.test(
          value,
        ) &&
        !/(next steps|methodology|data basis|data coverage|data source|charts|下一步|数据来源|口径|图表)/i.test(
          section,
        )
      ) {
        const score =
          /conclu|finding|summary|takeaway|headline|结论|概要|摘要|要点|小结|综述/i.test(
            section,
          )
            ? 5
            : 0;
        lines.push({ value, score: score + (/\d[%％]/.test(value) ? 1 : 0) });
      }
    }
    if (n.type === "table") {
      const table = n.children.map((r: any) =>
        r.children.map((c: any) => plain(c).trim()),
      );
      const candidate = compact(table);
      if (candidate && candidate.score > (best?.score ?? 0)) best = candidate;
    }
    for (const c of n.children ?? []) visit(c);
  }
  visit(root);
  const range = text.match(
    /(20\d\d[-/]\d{1,2}[-/]\d{1,2})\s*(?:→|至|到|to|~|–|—|-)\s*(20\d\d[-/]\d{1,2}[-/]\d{1,2})/i,
  );
  if (range) dates = range[1] + " – " + range[2];
  const top = lines.reduce((m, l) => Math.max(m, l.score), 0);
  const choice = lines.filter((l) => l.score >= Math.max(0, top - 1));
  let lead = choice[0]?.value ?? "";
  if ((lead.length < 105 || /[:：]$/.test(lead)) && choice[1] && top >= 5)
    lead += " " + choice[1].value;
  const sentence = lead.match(/^(.{35,180}?[。！？]|.{55,180}?[.!?](?=\s|$))/u);
  if (lead.length > 200 && sentence) lead = sentence[1];
  const grid =
    best?.grid.map((r, i) =>
      r.map((v, j) => {
        if (i && j && /^[+−-]?[\d.,]+[%％]\s*[（(]/.test(v))
          return v.split(/[（(]/)[0].trim();
        return short(v, 50);
      }),
    ) ?? [];
  return {
    title,
    dates,
    lead: short(lead, 210).replace(/[:：]$/, "。"),
    grid,
    charts,
  };
}
