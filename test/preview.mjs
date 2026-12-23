import test from "node:test";
import assert from "node:assert/strict";
import {
  prices,
  metrics,
  correlation,
  parseCsv,
  assemble,
} from "../src/market-data.ts";
import { tracker, readTable, activity } from "../src/progress.ts";
const rows = parseCsv(
  "timeline_date,symbol,adjusted_close_price\n2026-01-03T00:00:00,A,10\n2026-01-02,A,11\n2026-01-02,B,12\n2026-01-03,B,14\n2026-01-04,B,18",
);
test("align common sessions chronologically without filling missing data", () => {
  const q = prices(rows, false);
  assert.deepEqual(q.dates, ["2026-01-02", "2026-01-03"]);
  assert.deepEqual(q.lines[0].close, [11, 10]);
  assert.equal(prices([...rows, rows[0]], false), undefined);
  assert.equal(prices(rows, true), undefined);
  assert.equal(
    prices([{ ...rows[0], adjusted_close_price: "" }, ...rows.slice(1)], false),
    undefined,
  );
});
test("crypto quote turnover and calendar data", () => {
  const q = prices(
    [
      {
        symbol: "BTCUSDT",
        date: new Date("2026-02-01"),
        close: 4,
        quote_asset_volume: 0,
      },
      { symbol: "BTCUSDT", date: "20260202", close: 3, quote_asset_volume: 10 },
    ],
    true,
  );
  assert.deepEqual(q.lines[0].volume, [0, 10]);
  assert.deepEqual(q.dates, ["2026-02-01", "2026-02-02"]);
});
test("percentage point fields only, do not combine unrelated markets", () => {
  const r = [
    {
      symbol: "AA",
      period_return_pct: 3.12,
      ann_volatility_pct: 5,
      max_drawdown_pct: -3,
    },
  ];
  assert.deepEqual(metrics(r)[1], ["AA", "+3.12%", "5.00%", "-3.00%"]);
  assert.equal(assemble([rows, r], false).grid, undefined);
  assert.equal(metrics([{ symbol: "X", vol: 0.34 }]), undefined);
  assert.throws(() => parseCsv("symbol,price\nA,1,2"));
});
test("validate symmetric correlations", () => {
  const r = [
    { symbol: "A", A: 1, B: -0.35 },
    { symbol: "B", A: -0.35, B: 1 },
  ];
  assert.equal(correlation(r).data[1][0], -0.35);
  r[0].B = 1.1;
  assert.equal(correlation(r), undefined);
});
test("never fetch non-storage hosts or redirects", async () => {
  const signal = new AbortController().signal;
  for (const url of [
    "https://example.invalid/x",
    "http://localhost/",
    "https://dola-singapore-1258344701.cos-internal.ap-singapore.tencentcos.cn.attacker.invalid/x",
  ])
    await assert.rejects(
      readTable({ name: "x.csv", fileUrl: url }, signal),
      /origin/,
    );
});
test("scope follow-ups to the new prefix and retain progress on transient errors", async () => {
  const job = tracker("conv", false, "analysis_1234_", true);
  const file = (name) => ({
    name,
    type: "file",
    fileUrl:
      "https://dola-singapore-1258344701.cos-internal.ap-singapore.tencentcos.cn/" +
      name,
  });
  let list = [file("metrics.csv")],
    requests = 0;
  const api = async () => ({ workspaceFiles: async () => ({ data: list }) });
  const signal = new AbortController().signal;
  const orig = globalThis.fetch;
  try {
    globalThis.fetch = async (_, options) => {
      requests++;
      assert.equal(options.redirect, "error");
      const body = "symbol,interval_return_pct\nA,5\nB,-2";
      return new Response(body, {
        headers: { "content-length": String(body.length) },
      });
    };
    await job.tick(api, signal, true);
    assert.equal(requests, 0);
    list.push(file("analysis_1234_metrics.csv"));
    await job.tick(api, signal, true);
    assert.equal(requests, 1);
    assert.equal(job.snapshot().preview.grid[1][1], "+5.00%");
    await job.tick(
      async () => {
        throw Error();
      },
      signal,
      true,
    );
    assert.equal(job.snapshot().preview.grid[1][1], "+5.00%");
    assert.ok(!JSON.stringify(job.snapshot()).includes("https:"));
  } finally {
    globalThis.fetch = orig;
  }
});
test("only expose completed action categories of matching reply", () => {
  const event = {
    type: "tool-result",
    toolName: "execute_python",
    toolStatus: "success",
  };
  const r = {
    data: [
      { message_id: "wrong", content: [event] },
      {
        message_id: "one",
        content: [
          event,
          event,
          { ...event, type: "step-think" },
          { ...event, toolName: "generate_python_chart", toolStatus: "failed" },
        ],
      },
    ],
  };
  assert.deepEqual(activity(r, "one"), ["compute"]);
  assert.deepEqual(activity(r, "other"), []);
});
