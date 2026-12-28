import test from "node:test";
import assert from "node:assert/strict";
import { handlers } from "../src/service.ts";
import { settings } from "../src/config.ts";
import { fileURLToPath } from "node:url";

test("completed receipt on first poll and reload restores only its own candles without submission", async () => {
  const old = global.fetch,
    path = settings.tokenFile;
  settings.tokenFile = fileURLToPath(import.meta.url);
  const prefix = "analysis_1234abcd_";
  const ticket = "test";
  const receipt = { id: "chat", mid: "msg", prefix, finishedAt: 123 };
  const pending = {
    resolve: async (k, submit) => {
      assert.equal(k, ticket);
      assert.equal(submit, false);
      return receipt;
    },
    finish: () => assert.fail("must not reset elapsed time"),
  };
  let files = 0;
  const csv =
    "symbol,timeline_date,price_open,price_high,price_low,price_close,volume_1d\nAAA,2026-01-01,2,3,1,2,5\nAAA,2026-01-02,2,4,1,3,6";
  const file = (name) => ({
    name,
    type: "file",
    fileUrl:
      "https://dola-singapore-1258344701.cos.ap-singapore.myqcloud.com/" + name,
  });
  try {
    global.fetch = async (url, opts) => {
      if (String(url).endsWith(prefix + "daily.csv"))
        return new Response(csv, {
          headers: { "content-length": String(csv.length) },
        });
      const { action } = JSON.parse(opts.body);
      if (action === "list")
        return Response.json({
          code: 0,
          data: [
            {
              message_id: "msg",
              message_type: "system",
              status: 0,
              content: "Finished",
            },
          ],
        });
      assert.equal(action, "workspace_files");
      files++;
      if (files === 1) throw Error("temporary inventory failure");
      return Response.json({
        code: 0,
        data: [file("another_daily.csv"), file(prefix + "daily.csv")],
      });
    };
    const call = async (id) =>
      (
        await handlers(
          {},
          new Map(),
          pending,
        )(
          new Request("https://local.test", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ id, mid: "msg", action: "status", ticket }),
          }),
        )
      ).json();
    for (let i = 0; i < 2; i++) {
      const r = await call("chat");
      assert.equal(r.finishedAt, 123);
      assert.equal(r.preview.market.lines[0].candles.length, 2);
    }
    assert.equal((await call("different")).preview, undefined);
    assert.equal(files, 3);
  } finally {
    settings.tokenFile = path;
    global.fetch = old;
  }
});
