import test from "node:test";
import assert from "node:assert/strict";
import { summarize } from "../src/summary.ts";
test("condenses long reports, keeping core metrics and chart order", () => {
  const url = "https://domery.ai/chart.png";
  const s = summarize(
    "# Overview\n## Conclusion First\nLosses across the board.\n\n|Metric|A|B|\n|---|---|---|\n|Start price|100|101|\n|Total return|−4%|+2%|\n|Max drawdown|−7%|−4%|\n|Volatility|33%|12%|\n\n![chart](" +
      url +
      ")\n![chart](" +
      url +
      ")\n![second](https://domery.ai/2.png)\n## Further research\nPRIVATE DETAIL",
  );
  assert.equal(s.grid.length, 4);
  assert.equal(s.grid[1][1], "−4%");
  assert.equal(s.charts.length, 2);
  assert.doesNotMatch(JSON.stringify(s), /PRIVATE DETAIL|Start price/);
});
test("中文摘要与倒序的交易日", () => {
  const s = summarize(
    "## 核心结论\n最近两日上涨家数增加。\n\n2026-12-01 至 2026-12-18\n\n|日期|上涨|下跌|\n|---|---|---|\n|12-18|99|42|\n|12-17|84|51|",
  );
  assert.equal(s.grid[1][0], "12-18");
  assert.match(s.lead, /上涨/);
  assert.match(s.dates, /2026-12-18/);
});
test("safe fallback without tables or trusted charts", () => {
  const s = summarize(
    "![unsafe](https://domery.ai.evil.invalid/image.png)\n\n" + "A".repeat(600),
  );
  assert.ok(s.lead.length <= 210);
  assert.deepEqual(s.charts, []);
  assert.deepEqual(s.grid, []);
});
