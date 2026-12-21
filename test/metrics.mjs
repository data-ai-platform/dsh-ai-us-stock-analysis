import test from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../src/summary.ts";
import { displayGrid, takeaway, chartLabels } from "../src/presentation.ts";
test("most recent five weeks including year rollover", () => {
  const t = summarize(
    "2025-11-01 to 2026-01-09\n\n| Week of | EW Return | Avg Advancers | Avg Decliners |\n|---|---|---|---|\n" +
      ["Nov 14", "Nov 21", "Nov 28", "Jan 05", "Dec 07", "Dec 14", "Dec 29"]
        .map((d, i) => "|" + d + "|+" + i + "%|45|54|")
        .join("\n"),
  );
  assert.deepEqual(
    t.grid.slice(1).map((r) => r[0]),
    ["Jan 05", "Dec 29", "Dec 14", "Dec 07", "Nov 28"],
  );
  assert.match(takeaway(t, true, false), /1月5日当周.*\+3%.*\+6%/);
});
test("prefer cumulative, volatility and drawdown over dates and supplementary metrics", () => {
  const t = summarize(
    "|Metric|ABC|XYZ|\n|---|---|---|\n|Last 7-day return|+77%|+6%|\n|Maximum drawdown date|2026-01-02|2026-01-05|\n|Annualized volatility|10%|12%|\n|Cumulative return|+5.00%|−2.2%|\n|Maximum drawdown|-2%|-6%|",
  );
  assert.deepEqual(
    displayGrid(t.grid, true).map((r) => r[0]),
    ["指标", "累计收益", "年化波动率", "最大回撤"],
  );
  assert.match(takeaway(t, true, false), /ABC.*5.00%.*XYZ.*2.2%/);
});
test("align return columns by coin and matching horizon only", () => {
  const input =
    "|Coin|Close|7-Day|90-Day|\n|---|---|---|---|\n|A|1|2%|9%|\n|B|2|1%|3%|\n\n|Coin|30-Day Ann. Volatility|90-Day Max Drawdown|\n|---|---|---|\n|B|8%|-5%|\n|A|4%|-4%|";
  const s = summarize(input);
  assert.deepEqual(s.grid[1], ["B", "3%", "8%", "-5%"]);
  assert.deepEqual(displayGrid(s.grid, true)[0], [
    "币种",
    "90日收益率",
    "30日年化波动率",
    "90日最大回撤",
  ]);
  for (const x of ["|C|2|", "|A|2|"])
    assert.ok(
      !summarize(input.replace("|B|2|", x)).grid[0].includes("90D Return"),
    );
  assert.ok(
    !summarize(input.replace("90-Day Max", "60-Day Max")).grid[0].includes(
      "90D Return",
    ),
  );
});
test("concise bilingual chart tabs distinguish repeated labels", () => {
  const charts = [
    "Figure 1: Daily market breadth diverging bar chart",
    "Normalized price chart",
    "Correlation heatmap",
    "Drawdown Curves",
    "7-Day Rolling Quote Turnover",
    "Drawdown chart",
    "Unknown ".repeat(20),
  ].map((alt) => ({ alt }));
  assert.deepEqual(chartLabels(charts, true), [
    "涨跌分布",
    "归一化走势",
    "相关性",
    "回撤曲线",
    "成交额",
    "回撤曲线 2",
    "图表 7",
  ]);
  assert.deepEqual(chartLabels(charts, false), [
    "Market Breadth",
    "Indexed Prices",
    "Correlation",
    "Drawdown",
    "Turnover",
    "Drawdown 2",
    "Chart 7",
  ]);
});
test("complete sentences preserve decimals and Chinese punctuation", () => {
  for (const a of [
    "The strongest stock gained 5.7% while the weakest fell by 37.2%.",
    "同期最大回撤为 12.3%，其余标的跌幅较小。",
  ]) {
    const s = summarize("## Headline Finding\n" + a + " " + "X".repeat(320));
    assert.equal(s.lead, a);
  }
});
import { cardGrid } from "../src/presentation.ts";
test("wide comparison preserves all five tickers", () => {
  const grid = [
    ["Metric", "A", "B", "C", "D", "E"],
    ["Total return", "1%", "2%", "3%", "4%", "5%"],
  ];
  assert.deepEqual(cardGrid(grid, true, false).at(-1), ["E", "5%"]);
  assert.deepEqual(cardGrid(grid, false, false)[0], ["Symbol", "Total return"]);
});
