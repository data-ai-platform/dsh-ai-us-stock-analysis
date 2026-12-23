import test from "node:test";
import assert from "node:assert/strict";
import { seriesFrom } from "../src/series.ts";
import { waitForAnalysis } from "../src/wait.ts";
import { DomeryApiError } from "../src/api.ts";

test("keep waiting for pending messages without a poll count limit", async () => {
  let count = 0;
  const controller = new AbortController();
  assert.equal(
    await waitForAnalysis(
      async (signal) => {
        assert.equal(signal, controller.signal);
        return { state: ++count === 252 ? "ready" : "pending" };
      },
      controller.signal,
      1,
    ),
    "ready",
  );
  assert.equal(count, 252);
});
test("stop interrupts polling immediately and prevents another lookup", async () => {
  const c = new AbortController();
  let calls = 0;
  const running = waitForAnalysis(async () => {
    calls++;
    return { state: "pending" };
  }, c.signal);
  setImmediate(() => c.abort());
  await assert.rejects(running, { name: "AbortError" });
  assert.equal(calls, 1);
});
test("missing messages, transient errors, terminal states and login", async () => {
  const signal = new AbortController().signal;
  const responses = ["unresolved", "pending", "ready"];
  let n = 0;
  assert.equal(
    await waitForAnalysis(
      async () => {
        if (!n++) throw Error();
        return { state: responses.shift() };
      },
      signal,
      1,
    ),
    "ready",
  );
  for (const state of ["needs-input", "stopped", "failed", "unresolved"])
    assert.equal(
      await waitForAnalysis(async () => ({ state }), signal, 1),
      state,
    );
  assert.equal(
    await waitForAnalysis(
      async () => {
        throw new DomeryApiError("auth", "expired");
      },
      signal,
      1,
    ),
    "login",
  );
  assert.equal(
    await waitForAnalysis(
      async () => {
        throw Error();
      },
      signal,
      1,
    ),
    "error",
  );
});
test("read comparison tables in either orientation and keep exact labels", () => {
  const a = seriesFrom(
    [
      ["Coin", "Return", "Volatility"],
      ["BTC", "−1.20%", "4%"],
      ["ETH", "+2%", "5%"],
    ],
    false,
    true,
  );
  const b = seriesFrom(
    [
      ["Metric", "BTC", "ETH"],
      ["Return", "−1.20%", "+2%"],
      ["Volatility", "4%", "5%"],
    ],
    false,
    true,
  );
  assert.deepEqual(a, b);
  assert.equal(a.length, 2);
  assert.deepEqual(a[0].points[0], { name: "BTC", raw: "−1.20%", value: -1.2 });
});
test("oldest point first, no guessing or missing cells", () => {
  const grid = [
    ["Date", "Return"],
    ["Dec 2", "+2%"],
    ["Dec 1", "−1%"],
  ];
  assert.deepEqual(
    seriesFrom(grid, true, false)[0].points.map((p) => p.value),
    [-1, 2],
  );
  for (const raw of ["N/A", "4", "3 USD", "", "10x", "-"]) {
    grid[2][1] = raw;
    assert.deepEqual(seriesFrom(grid, true, false), []);
  }
});
