import { levelsFrom } from "./finance.ts";
import { chronological, family, priority, timeHeader } from "./metrics.ts";
import { unified } from "unified";
import parse from "remark-parse";
import gfm from "remark-gfm";

const markdown = unified().use(parse).use(gfm);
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
        "https://axirow.ai",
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
type Selection = { score: number; grid: string[][]; timeline?: boolean };
function compact(table: string[][], end?: string): Selection | undefined {
  const [head, ...rows] = table;
  if (
    !rows.length ||
    head.length < 2 ||
    !head[0] ||
    (/^(item|data source|项目说明)$/i.test(head[0]) &&
      /detail|value|详情|说明/i.test(head[1]))
  )
    return;
  const numeric = (s: string) => /[0-9]/.test(s);
  const ranked = (arr: string[], hasNumber: (i: number) => boolean) => {
    const candidates = arr
      .map((s, i) => ({ i, score: priority(s), type: family(s) }))
      .filter((x) => x.score && hasNumber(x.i))
      .sort((a, b) => b.score - a.score);
    const used = new Set<string>();
    return candidates
      .filter((x) => {
        if (used.has(x.type)) return false;
        used.add(x.type);
        return true;
      })
      .map((x) => x.i);
  };
  if (rows.some((r) => r.length !== head.length)) return;
  const horizontal = ranked(
    head,
    (i) => i > 0 && rows.some((r) => numeric(r[i] || "")),
  );
  const vertical = ranked(
    rows.map((r) => r[0]),
    (i) => rows[i].slice(1).some(numeric),
  );
  if (timeHeader.test(head[0])) {
    const sorted = rows
      .map((row) => ({ key: chronological(row[0], end), row }))
      .filter((x) => x.key !== undefined)
      .sort((a, b) => b.key! - a.key!);
    if (sorted.length) {
      const cols = horizontal.length
        ? horizontal.slice(0, 4)
        : head.map((_, i) => i).slice(1, 5);
      const project = (r: string[]) => [r[0], ...cols.map((i) => r[i] ?? "")];
      const breadth =
        cols.some((i) => family(head[i]) === "up") &&
        cols.some((i) => family(head[i]) === "down");
      return {
        timeline: true,
        score:
          breadth && cols.some((i) => family(head[i]) === "ret")
            ? 28
            : horizontal.length
              ? 8
              : 2,
        grid: [project(head), ...sorted.slice(0, 5).map((x) => project(x.row))],
      };
    }
  }
  const score = (fields: string[]) =>
    fields.reduce((sum, s) => sum + priority(s), 0);
  const across = horizontal.slice(0, 3),
    down = vertical.slice(0, 3);
  if (
    down.length &&
    score(down.map((i) => rows[i][0])) >= score(across.map((i) => head[i]))
  ) {
    return {
      score: score(down.map((i) => rows[i][0])),
      grid: [head, ...down.map((i) => rows[i])].map((r) => r.slice(0, 9)),
    };
  }
  if (across.length)
    return {
      score: score(across.map((i) => head[i])),
      grid: table
        .slice(0, 9)
        .map((r) => [r[0], ...across.map((i) => r[i] ?? "")]),
    };
  if (!rows.some((r) => r.slice(1).some(numeric))) return;
  return { score: 1, grid: table.slice(0, 4).map((r) => r.slice(0, 5)) };
}
// Join only a clearly labeled performance table to risk data for the same unique assets.
function addPerformance(grid: string[][], tables: string[][][]) {
  const [h, ...rows] = grid;
  if (
    !h ||
    !/^(coin|symbol|ticker|asset|币种|标的)$/i.test(h[0]) ||
    h.some((s) => family(s) === "ret") ||
    !h.some((s) => family(s) === "dd")
  )
    return grid;
  const keys = new Set(rows.map((r) => r[0]));
  if (keys.size !== rows.length) return grid;
  for (const [head, ...items] of tables) {
    if (
      head[0] !== h[0] ||
      items.length !== rows.length ||
      !head.some((s) => /close|收盘/i.test(s))
    )
      continue;
    const map = new Map(items.map((r) => [r[0], r]));
    if (map.size !== rows.length || !rows.every((r) => map.has(r[0]))) continue;
    const periods = head
      .map((s, i) => ({
        i,
        days: Number(
          s.match(/^(\d+)[ -]?(?:day|d|日|天)(?: return|收益率)?$/i)?.[1],
        ),
      }))
      .filter(
        (p) => p.days && items.every((r) => /^[+−-]?[\d.]+[%％]$/.test(r[p.i])),
      )
      .sort((a, b) => b.days - a.days);
    const ddDays = Number(
      h
        .find((s) => family(s) === "dd")
        ?.match(/(\d+)[ -]?(?:days?|d|日|天)/i)?.[1],
    );
    const p = periods.find((x) => x.days === ddDays);
    if (!p || periods.length < 2) continue;
    const columns = h
      .map((s, i) => ({ type: family(s), i }))
      .filter((x) => ["vol", "dd"].includes(x.type));
    return [
      [h[0], p.days + "D Return", ...columns.map((x) => h[x.i])],
      ...rows.map((r) => [
        r[0],
        map.get(r[0])![p.i],
        ...columns.map((x) => r[x.i]),
      ]),
    ];
  }
  return grid;
}
function sentence(text: string) {
  const s = text
    .replace(
      /^(?:finding|key finding|conclusion|核心结论|结论)\s*[:：]\s*/i,
      "",
    )
    .trim();
  if (!s || (/[:：]$/.test(s) && s.length < 100)) return "";
  const segmenter = new Intl.Segmenter(/[㐀-鿿]/.test(s) ? "zh" : "en", {
    granularity: "sentence",
  });
  let out = "";
  for (const part of segmenter.segment(s)) {
    if (out.length + part.segment.trimEnd().length > 230) break;
    out += part.segment;
    if (out.trim().length >= 48) break;
  }
  return out.trim().replace(/[:：]$/, "");
}
export function summarize(text: string) {
  const root = markdown.parse(text);
  const charts: { src: string; alt: string }[] = [];
  const lines: { value: string; score: number }[] = [];
  let title = "",
    section = "",
    dates = "",
    best: ReturnType<typeof compact>;
  const tables: string[][][] = [];
  const range = text.match(
    /(20\d\d[-/]\d{1,2}[-/]\d{1,2})\s*(?:→|至|到|to|~|–|—|-)\s*(20\d\d[-/]\d{1,2}[-/]\d{1,2})/i,
  );
  if (range) dates = range[1] + " – " + range[2];
  function visit(n: any) {
    if (
      n.type === "image" &&
      safe(n.url) &&
      !charts.some((c) => c.src === n.url) &&
      charts.length < 8
    )
      charts.push({
        src: n.url,
        alt: /domm?ery/i.test(n.alt || "") ? "" : short(n.alt || "", 180),
      });
    if (n.type === "heading") {
      section = plain(n).trim();
      if (!title && n.depth === 1) title = short(section, 96);
    }
    if (n.type === "paragraph") {
      const value = plain(n).trim();
      if (
        value.length > 5 &&
        !/domm?ery/i.test(value) &&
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
      tables.push(table);
      const candidate = compact(table, range?.[2]);
      if (
        candidate &&
        !candidate.grid.some((row) =>
          row.some((cell) => /domm?ery/i.test(cell)),
        ) &&
        candidate.score > (best?.score ?? 0)
      )
        best = candidate;
    }
    for (const c of n.children ?? []) visit(c);
  }
  visit(root);
  const top = lines.reduce((m, l) => Math.max(m, l.score), 0);
  const choice = lines.filter((l) => l.score >= Math.max(0, top - 1));
  const lead = choice.map((l) => sentence(l.value)).find(Boolean) || "";
  const grid =
    addPerformance(best?.grid ?? [], tables).map((r, i) =>
      r.map((v, j) => {
        if (i && j && /^[+−-]?[\d.,]+[%％]\s*[（(]/.test(v))
          return v.split(/[（(]/)[0].trim();
        return short(v, 50);
      }),
    ) ?? [];
  const levels = levelsFrom(tables);
  return {
    ...(levels.length ? { levels } : {}),
    title: /domm?ery/i.test(title) ? "" : title,
    dates,
    lead,
    timeline: best?.timeline ?? false,
    grid,
    charts,
  };
}
