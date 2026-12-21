import z from "@deepseek-ai/schemastery";
import { defineTool } from "@deepseek-ai/dsh-tools";

import { account } from "./account.ts";
import { handlers, launch, status, failure } from "./service.ts";
import { base } from "./config.ts";
export const name = "dsh-ai-us-stock-analysis";
export const inject = ["tools", "systemPrompt"];
export const Config = z.object({});
const description =
  "Analyze US equities (美股、美股行情、复权日线) with Domery using adjusted daily prices. Compare stocks, draw charts, calculate returns or drawdowns. No live quotes.";
const body = `For US equity price analysis, use domery_us_stock_analyze once with the original question. The US Equity Daily Trading Data library is preselected. Skip knowledge-base selection and duplicate calls to generic report tools. Respect explicit tool choices. Never send secrets, use for crypto or place trades. If cloud processing is unclear, explain that the question goes to Domery and may use credits before asking for confirmation. For follow-ups pass the prior US stock conversation_id only. For progress use domery_us_stock_status with both IDs. On pending, give the conversation link and say the card will update automatically. End the turn. Do not resubmit after errors or timeout. If login is needed, use the account card. The card previews key findings, metrics and charts. Direct users to the returned Domery conversation for the full report. Do not paste the full report into chat. Never fabricate figures. Reply in the user's language.`;
const output = {
  schema: {
    type: "object",
    additionalProperties: false,
    properties: {
      text: { type: "string", required: true },
      payload: { type: "json", required: true },
    },
  },
  render: (_, value) => [{ type: "text", text: value.text }],
  presentationMeta: (_, value) => value.payload,
};
const presentation = {
  output,
  presentCall: () => ({
    card: "generic",
    title: "Domery US Stocks",
    kind: "fetch",
  }),
  presentResult: () => ({ card: "generic", title: "Domery US Stocks" }),
};
function result(state: string, id?: string, mid?: string, title?: string) {
  const payload = {
    kind: "domery-us-stock",
    state,
    ...(id && mid ? { id, mid } : {}),
    ...(title ? { title, startedAt: Date.now() } : {}),
  };
  const link = id
    ? base + "/ai-chat?conversation=" + encodeURIComponent(id)
    : "";
  const text =
    state === "login"
      ? "Authorize Domery from the Domery account card, then retry."
      : state === "error"
        ? "Could not confirm the request. Check Domery before resubmitting."
        : "Domery US Stocks " +
          state +
          " conversation_id=" +
          id +
          " message_id=" +
          mid +
          " " +
          link +
          (state === "pending"
            ? " The summary card refreshes automatically. Link to the full report in Domery. Do not resubmit or wait."
            : "");
  return { text, payload };
}
export function apply(ctx) {
  const auth = account();
  ctx.effect(() => () => auth.dispose(), name + ".auth");
  ctx.inject(["connection"], (scoped) =>
    scoped.effect(() => {
      const dispose = scoped.connection.fetch.register({
        path: "/api/dsh-ai-us-stock-analysis/cloud",
        methods: ["POST"],
        requestBody: "buffered",
        fetch: handlers(auth),
      });
      return () => {
        void dispose();
      };
    }, name + ".api"),
  );
  ctx.effect(
    () =>
      ctx.systemPrompt.section({
        name: "tool:domery-us-stock",
        order: 118,
        text: body,
      }),
    name + ".prompt",
  );
  const make = defineTool({
    name: "domery_us_stock_analyze",
    description,
    parameters: {
      question: {
        type: "string",
        required: true,
        description: "Original US equity question without credentials.",
      },
      conversation_id: {
        type: "string",
        description:
          "Only for a follow-up in a previous Domery US stock conversation.",
      },
    },
    ...presentation,
    async execute({ question, conversation_id }, exec) {
      try {
        const { id, mid } = await launch(
          question,
          conversation_id,
          exec.signal,
        );
        return result("pending", id, mid, question.slice(0, 180));
      } catch (e) {
        return result(failure(e));
      }
    },
  });
  const check = defineTool({
    name: "domery_us_stock_status",
    description:
      "Check an existing Domery US equity analysis without creating a new task.",
    parameters: {
      conversation_id: { type: "string", required: true },
      message_id: { type: "string", required: true },
    },
    ...presentation,
    async execute({ conversation_id: id, message_id: mid }, exec) {
      try {
        return result((await status(id, mid, exec.signal)).state, id, mid);
      } catch (e) {
        return result(failure(e), id, mid);
      }
    },
  });
  for (const tool of [make, check])
    ctx.effect(() => ctx.tools.register(tool), name + "." + tool.name);
}
