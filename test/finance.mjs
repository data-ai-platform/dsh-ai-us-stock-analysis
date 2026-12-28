import test from "node:test";
import assert from "node:assert/strict";
import { windows, identity, comparative, levelsFrom } from "../src/finance.ts";
import { summarize } from "../src/summary.ts";
test("ranges use calendar months, handle leap day, skip unavailable and redundant spans", () => {
  const dates = Array.from({ length: 60 }, (_, i) =>
    new Date(Date.UTC(2024, 1, 1 + i)).toISOString().slice(0, 10),
  );
  assert.deepEqual(windows(dates, true), [
    [7, "7D"],
    [31, "1M"],
  ]);
  assert.deepEqual(windows(dates.slice(-30), false), []);
});
test("ranking checks close-to-close return independently from drawdown", () => {
  const s = comparative(
    [
      { name: "A", close: [100, 100, 90] },
      { name: "B", close: [100, 150, 99] },
    ],
    true,
  );
  assert.match(s, /收益最高的是 B.*回撤最浅的是 A/);
});
test("only sourced, numeric levels from a report table", () => {
  const s = summarize(
    "## 关键价位\n\n| 方向 | 价格 | 依据 |\n|---|---|---|\n| 支撑 1 | 133.6 | 低点 |\n| 压力 1 | 145.9 | 摆动高点 |",
  );
  assert.deepEqual(
    s.levels.map((l) => l.price),
    [133.6, 145.9],
  );
  assert.deepEqual(
    levelsFrom([[[], ["Support", "123", ""], ["压力", "2%", "abc"]]]),
    [],
  );
});
test("unmapped symbols retain their identity without speculative labels", () => {
  assert.equal(identity("ABCXYZ", false).name, undefined);
  assert.equal(identity("BTCUSDT", true).currency, "USDT");
});
