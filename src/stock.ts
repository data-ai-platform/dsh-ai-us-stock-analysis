import { wantsNews, webGuide } from "./context.ts";
import {
  chartInstruction,
  replyLanguage,
  type ReplyLanguage,
} from "./language.ts";
import type { DomeryApi, NewConversationParams } from "./api.ts";
import {
  conversationIdFrom,
  messageIdFrom,
  lastCompletedMessage,
} from "./fragment.ts";
export const repo = "market-384b5ed5-f335-c9ce-379f-f2eb4669a191";
export const valid = (v: unknown): v is string =>
  typeof v === "string" && /^[a-zA-Z0-9_-]{1,100}$/.test(v);
export function requestStock(
  question: string,
  id?: string,
  lang: ReplyLanguage = replyLanguage(question),
  search = wantsNews(question),
): NewConversationParams {
  if (!question?.trim() || (id !== undefined && !valid(id)))
    throw Error("Invalid request");
  const guidance =
    "Use only the selected US equity dataset. Reply in the language requested or the language of the question. Lead with the finding. State the actual date range, latest available date, currency, adjustment basis and missing data. Never present daily data as live. Only report calculated metrics. Use Markdown tables for comparisons. If data is unavailable, say so.";
  return {
    content:
      question.trim() +
      "\n\n" +
      (search
        ? guidance.replace(
            /^Use only [^.]+\. ?|^仅使用指定的加密货币知识库。/,
            "",
          ) + webGuide
        : guidance) +
      (question.includes("The client renders") ? "" : chartInstruction(lang)) +
      (lang === "zh"
        ? " 遵循用户要求；默认用简体中文。"
        : " Use English unless explicitly requested otherwise."),
    model_id: "20210", // DeepSeek V4.1 Flash
    thinking_enabled: false,
    ...(search ? { use_search: 1 as const } : {}),
    repo_info: [{ type: "table_repo", values: [repo] }],
    ...(id ? { conversation_id: id } : {}),
  };
}
export async function start(
  api: DomeryApi,
  q: string,
  previous?: string,
  lang?: ReplyLanguage,
  search?: boolean,
) {
  const r = await api.newConversation(requestStock(q, previous, lang, search));
  const id = conversationIdFrom(r) || previous,
    mid = messageIdFrom(r);
  if (!valid(id) || !valid(mid)) throw Error("Unconfirmed submission");
  return { id, mid };
}
export async function inspect(api: DomeryApi, id: string, mid: string) {
  if (!valid(id) || !valid(mid)) throw Error("Invalid IDs");
  const find = (d: any) =>
    (Array.isArray(d) ? d : (d?.messages ?? [])).find(
      (m: any) => (m.message_id ?? m.messageId ?? m.id) === mid,
    );
  const result = await api.listMessages(id);
  let m = find(result.data);
  if (!m) return { state: "unresolved" };
  if (Number(m.status) === -1)
    m = find((await api.listMessages(id, false)).data);
  if (!m || m.message_type === "user" || m.role === "user")
    return { state: "unresolved" };
  switch (String(m.status)) {
    case "1":
      return { state: "pending" };
    case "2":
      return { state: "stopped" };
    case "3":
      return { state: "needs-input" };
    case "5":
      return { state: "failed" };
    case "0": {
      const content = lastCompletedMessage(result, mid)?.content;
      return content?.trim()
        ? { state: "ready", content }
        : { state: "unresolved" };
    }
    default:
      return { state: "unresolved" };
  }
}
