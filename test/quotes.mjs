import test from "node:test";
import assert from "node:assert/strict";
import { prices } from "../src/market-data.ts";
import { aggregate, quoteOnly, quoteRequest } from "../src/quotes.ts";
import { makeDomeryApi } from "../src/api.ts";
test("route short quotes without matching the plugin's English name", () => {
  for (const q of [
    "用 AI US Stock Analysis 看一下 GOOGL 最近 90 个交易日的日 K 线和成交量。",
    "AI Crypto Analysis BTC K线",
    "show TSLA candlesticks",
    "看一下特斯拉走势",
  ])
    assert.ok(quoteOnly(q), q);
  for (const q of [
    "分析 BTC K线走势",
    "Why did the price drop?",
    "对比 ETH 和 SOL 的表现",
    "AAPL price dashboard",
    "forecast TSLA",
    "美股风险",
    "compare daily charts",
  ])
    assert.ok(!quoteOnly(q), q);
  assert.match(quoteRequest(true, true, "test_"), /Quote only/);
  assert.doesNotMatch(quoteRequest(false, false, "test_"), /Quote only/);
});
test("use complete adjusted OHLC, and reject partial bars", () => {
  const a = [1, 2].map((i) => ({
    symbol: "ABC",
    timeline_date: "2026-01-0" + i,
    price_open: 11,
    price_low: 9,
    price_high: 14,
    price_close: 12,
    volume_1d: 0,
  }));
  assert.deepEqual(prices(a, false).lines[0].candles[0], [11, 14, 9, 0]);
  a[0].price_high = 10;
  assert.equal(prices(a, false).lines[0].candles, undefined);
  delete a[0].price_close;
  a[0].adjusted_close_price = 10;
  assert.equal(prices(a, false).lines[0].candles, undefined);
});
test("crypto base volume, turnover and taker buy not interchangeable", () => {
  const a = [1, 2].map((i) => ({
    symbol: "BTCUSDT",
    date: "2026-01-0" + i,
    open: 11,
    low: 9,
    high: 14,
    close: 12,
    volume: 1,
    quote_asset_volume: 12,
    taker_buy_quote_asset_volume: 4,
  }));
  const line = prices(a, true).lines[0];
  assert.deepEqual(line.candles[0], [11, 14, 9, 1, 4]);
  assert.equal(line.volume[0], 12);
  a[0].taker_buy_quote_asset_volume = 14;
  assert.equal(prices(a, true).lines[0].candles[0].length, 4);
});
test("UTC weeks start Monday, aggregate without mutating daily data", () => {
  const bars = ["2026-01-31", "2026-02-01", "2026-02-02"].map((date, i) => ({
    timestamp: Date.parse(date),
    open: 1,
    high: 5 + i,
    low: 1,
    close: 3 + i,
    volume: 10,
    buy: 4,
    amount: 8,
  }));
  assert.deepEqual(aggregate(bars, "W")[0], {
    ...bars[0],
    timestamp: bars[1].timestamp,
    close: 4,
    high: 6,
    volume: 20,
    buy: 8,
    amount: 16,
  });
  assert.equal(aggregate(bars, "M")[1].volume, 20);
  assert.equal(bars[0].volume, 10);
});
test("expired production session is handled as sign-in required", async () => {
  let rejected = false;
  const api = makeDomeryApi(
    { apiUrl: "https://example.invalid", token: "mock", timeoutMs: 1000 },
    async () =>
      Response.json({
        code: 131202,
        message: "Authentication token is invalid or expired",
      }),
    undefined,
    () => {
      rejected = true;
    },
  );
  await assert.rejects(api.listMessages("x"), { kind: "auth" });
  assert.ok(rejected);
});

import { evidence } from "../src/turn.ts";
test("chat receives OHLCV and amount-weighted taker shares", () => {
  const text = evidence(
    {},
    {
      market: {
        dates: ["2026-01-01", "2026-01-02"],
        lines: [
          {
            name: "AAA",
            close: [12, 11],
            volume: [40, 60],
            candles: [
              [11, 14, 9, 2, 30],
              [12, 14, 9, 3, 12],
            ],
          },
        ],
      },
    },
  );
  const bar = JSON.parse(text.slice(text.indexOf("{"))).renderedCandlesticks[0];
  assert.equal(bar.takerBuyAmountPct, 42);
  assert.equal(bar.latestOHLCV.close, 11);
});
