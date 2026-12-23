import { family } from "./metrics.ts";
import { metricLabel } from "./presentation.ts";

// Read only explicit percentages. Never infer values from an image or fill gaps with zero.
export function seriesFrom(grid: string[][], timeline: boolean, zh: boolean) {
  if (grid.length < 2 || !grid[0]?.length) return [];
  const [head, ...rows] = grid;
  const vertical =
    /^(metrics?|指标|项目)$/i.test(head[0]) ||
    (rows.some(
      (row) =>
        ["ret", "dd", "vol"].includes(family(row[0])) &&
        row.slice(1).every((x) => /[%％]$/.test(x)),
    ) &&
      !head.some((x) => family(x)));
  const table = vertical ? head.map((_, i) => grid.map((row) => row[i])) : grid;
  const labels = table.slice(1).map((row) => row[0]);
  if (
    labels.length < 2 ||
    new Set(labels).size !== labels.length ||
    labels.some((x) => !x || x.length > 24)
  )
    return [];
  return table[0].flatMap((name, j) => {
    if (!j || !name || !["ret", "dd", "vol"].includes(family(name))) return [];
    const points = table.slice(1).map((row, i) => {
      const raw = (row[j] || "").replace(/\s*←\s*(best|worst)$/i, "").trim();
      return {
        name: labels[i],
        raw,
        value: Number(raw.slice(0, -1).replace("−", "-")),
      };
    });
    if (
      !points.every(
        (p) =>
          /^[+−-]?\d+(?:\.\d+)?[%％]$/.test(p.raw) && Number.isFinite(p.value),
      )
    )
      return [];
    return [
      {
        label: metricLabel(name, zh),
        kind: family(name),
        points: timeline ? points.reverse() : points,
      },
    ];
  });
}
