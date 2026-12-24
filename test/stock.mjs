import { summarize } from "../src/summary.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { requestStock, start, inspect } from "../src/stock.ts";
import { makeDomeryApi } from "../src/api.ts";
import { build } from "esbuild";
import { createRequire } from "node:module";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { handlers } from "../src/service.ts";
test("fixed US repo, default Flash model without skill, continuation only when specified", async () => {
  const q = requestStock("比较 NVDA 和 AAPL");
  assert.deepEqual(q.repo_info, [
    {
      type: "table_repo",
      values: ["market-384b5ed5-f335-c9ce-379f-f2eb4669a191"],
    },
  ]);
  assert.deepEqual(Object.keys(q).sort(), [
    "content",
    "model_id",
    "repo_info",
    "thinking_enabled",
  ]);
  assert.equal(q.model_id, "20210");
  assert.equal(q.thinking_enabled, false);
  assert.ok(q.content.startsWith("比较 NVDA 和 AAPL"));
  assert.throws(() => requestStock(" "));
  assert.throws(() => requestStock("x", "../bad"));
  let calls = 0;
  const api = makeDomeryApi(
    { token: "mock", apiUrl: "https://domery.ai", timeoutMs: 1000 },
    async (_, opts) => {
      calls++;
      assert.deepEqual(JSON.parse(opts.body), {
        action: "new",
        params: { ...q, conversation_id: "abc" },
      });
      return Response.json({
        code: 0,
        data: { conversation_id: "abc", message_id: "m" },
      });
    },
  );
  assert.deepEqual(await start(api, "比较 NVDA 和 AAPL", "abc"), {
    id: "abc",
    mid: "m",
  });
  assert.equal(calls, 1);
});
test("no automatic resubmission on missing confirmation", async () => {
  let n = 0;
  await assert.rejects(
    start(
      {
        newConversation: async () => {
          n++;
          return {};
        },
      },
      "AAPL",
    ),
  );
  assert.equal(n, 1);
});
test("never display old, missing or user messages", async () => {
  for (const [status, state] of [
    [0, "ready"],
    [1, "pending"],
    [2, "stopped"],
    [3, "needs-input"],
    [5, "failed"],
    [-1, "unresolved"],
  ]) {
    const api = {
      listMessages: async () => ({
        data: [
          { message_id: "a", content: "old", status: 0 },
          { message_id: "b", status, content: "new" },
          {
            message_id: "c",
            message_type: "user",
            status: 0,
            content: "question",
          },
        ],
      }),
    };
    const r = await inspect(api, "id", "b");
    assert.equal(r.state, state);
    assert.equal(r.content, status === 0 ? "new" : undefined);
    for (const mid of ["c", "d"])
      assert.equal((await inspect(api, "id", mid)).state, "unresolved");
  }
});
test("local endpoint rejects submissions and non JSON", async () => {
  const handle = handlers({});
  assert.equal((await handle(new Request("https://test.local"))).status, 415);
  assert.equal(
    (
      await handle(
        new Request("https://test.local", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: '{"action":"new","id":"a","mid":"b"}',
        }),
      )
    ).status,
    400,
  );
});
test("render GFM tables, allow Domery charts and suppress unsafe content", async () => {
  const r = await build({
    entryPoints: ["src/report.tsx"],
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    jsx: "automatic",
    external: ["react", "react/*"],
  });
  const out = { exports: {} };
  Function(
    "module",
    "require",
    r.outputFiles[0].text,
  )(out, createRequire(import.meta.url));
  const text =
    "|Price|NVDA|\n|---|---|\n|Close|100|\n\n![Chart](https://dola-singapore-1258344701.cos.ap-singapore.myqcloud.com/a.png)\n\n![Track](https://evil.invalid/x.png)\n\n<script>alert(1)</script>";
  const html = renderToStaticMarkup(
    createElement(out.exports.Report, {
      summary: summarize(text),
      href: "https://domery.ai/ai-chat?conversation=example",
      t: (k) => k,
    }),
  );
  assert.match(html, /data-view="overviewTab0"/);
  const table = renderToStaticMarkup(
    createElement(out.exports.Report, {
      summary: { ...summarize(text), charts: [] },
      t: (k) => k,
    }),
  );
  assert.match(table, /<table/);
  assert.match(table, /Close/);
  assert.match(html, /<img/);
  assert.match(html, /conversation=example/);
  assert.doesNotMatch(html, /evil.invalid|<script/);
});

for (const [question, expected] of [
  ["分析最近的走势", /直接在报告中画图展示/],
  ["Compare recent trends", /display it directly in the report/],
]) {
  test("request charts visible in the report: " + question, () => {
    for (const id of [undefined, "previous"]) {
      const { content } = requestStock(question, id);
      assert.match(content, expected);
      assert.doesNotMatch(
        content,
        /echarts|chart.?options|配置文件|chart.?json/i,
      );
    }
  });
}
