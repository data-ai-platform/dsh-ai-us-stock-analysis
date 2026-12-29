import { test } from "node:test";
import assert from "node:assert/strict";

import { build } from "esbuild";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
test("progress preview shows real data, caps inline rows and offers inline details", async () => {
  const { outputFiles } = await build({
    entryPoints: ["src/report.tsx"],
    write: false,
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react/*"],
  });
  const m = { exports: {} };
  Function(
    "module",
    "require",
    outputFiles[0].text,
  )(m, createRequire(import.meta.url));
  const view = (preview) =>
    renderToStaticMarkup(
      createElement(m.exports.Report, {
        t: (k) => k,
        busy: true,

        preview,
      }),
    );
  const p = {
    grid: [
      ["Symbol", "Return"],
      ["AAA", "+3%"],
      ["BBB", "0%"],
      ["CCC", "-2%"],
      ["DDD", "+7%"],
    ],
  };
  assert.match(view(p), /AAA/);
  assert.doesNotMatch(view(p), /DDD|<progress|role="timer"|<svg/);
  assert.match(view(p), /data-more/);
  assert.match(view({}), /fetching/);
  assert.match(
    view({
      market: { dates: ["2026-01-01", "2026-01-02"], lines: [{ name: "AAA" }] },
    }),
    /2026-01-02/,
  );
  assert.match(
    view({
      grid: [
        ["rank", "model", "tokens", "share_pct"],
        ["1", "test-model", "14000", "18.2"],
      ],
    }),
    /18.2%/,
  );
});
test("host tool slot renders localized progress before the first file", async () => {
  const { outputFiles } = await build({
    entryPoints: ["src/client.tsx"],
    loader: { ".png": "dataurl" },
    write: false,
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react/*"],
  });
  const m = { exports: {} };
  Function(
    "module",
    "require",
    outputFiles[0].text,
  )(m, createRequire(import.meta.url));
  let Tool;
  m.exports.apply({
    effect: (f) => f(),
    locale: { register() {}, getSnapshot: () => ({ active: "zh" }) },
    slots: {
      inject: (_, f) => f(),
      register: (o, c) => {
        if (o.name === "tool.call.toolview" && o.key.endsWith("_analyze"))
          Tool = c;
      },
    },
  });
  const html = renderToStaticMarkup(
    createElement(Tool, {
      phase: "start",
      callId: "sample",
      block: { input: { question: "看看今天走势" } },
    }),
  );
  assert.match(html, /data-live="fetching"/);
  assert.match(html, /正在获取/);
  assert.doesNotMatch(html, /data-workspace|<progress/);
});

test("Chat controls follow each user turn independently of DSH and report language", async () => {
  const { outputFiles } = await build({
    entryPoints: ["src/client.tsx"],
    loader: { ".png": "dataurl" },
    write: false,
    bundle: true,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react/*"],
  });
  const m = { exports: {} };
  Function(
    "module",
    "require",
    outputFiles[0].text,
  )(m, createRequire(import.meta.url));
  let Tail, active;
  m.exports.apply({
    effect: (f) => f(),
    locale: { register() {}, getSnapshot: () => ({ active }) },
    slots: {
      inject: (_, f) => f(),
      register: (o, c) => {
        if (o.name === "conversation.chat.turnTail") Tail = c;
      },
    },
  });
  for (const [locale, lang, uiLang] of [
    ["en-US", "zh"],
    ["zh-CN", "en"],
    [undefined, "zh"],
    ["fr", "zh"],
    ["zh-CN", "zh", "en"],
    ["en-US", "en", "zh"],
    ["zh-CN", "en", "ja"],
  ]) {
    active = locale;
    const lead = lang === "zh" ? "原始分析结论" : "Original report text";
    const meta = {
      kind: "us-stock-analysis",
      lang,
      uiLang,
      id: "session",
      mid: "message",
      state: "ready",
      hasImages: false,
      title: "risk analysis",
      compact: { lead, charts: [] },
      preview: {
        market: {
          dates: ["2026-01-01", "2026-01-02"],
          lines: [
            {
              name: "NVDA",
              close: [100, 101],
              candles: [
                [99, 102, 98, 30],
                [100, 103, 99, 40],
              ],
            },
          ],
        },
      },
    };
    const nodes = new Map([
      [1, { kind: "tool-call", data: { root: { meta } } }],
    ]);
    const html = renderToStaticMarkup(
      createElement(Tail, {
        turn: { turn: 1 },
        useChat: (f) =>
          f({ nodes, locations: { getTurn: () => nodes.keys() } }),
      }),
    );
    assert.ok(html.includes(lead));
    assert.ok(html.includes(uiLang==="ja"?"拡大":(uiLang ?? lang) === "zh" ? "放大" : "Expand"));
    assert.ok(!html.includes((uiLang ?? lang) === "zh" ? "Expand" : "放大"));
    assert.match(html, /MACD/);
  }
});
