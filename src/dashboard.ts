import { normalizeWorkspaceFiles } from "./fragment.ts";
const allowed = new Set([
  "dola-singapore-1258344701.cos-internal.ap-singapore.tencentcos.cn",
  "dola-singapore-1258344701.cos.ap-singapore.myqcloud.com",
]);
export function reportRef(response: any, mid: string) {
  const list = response?.data?.messages ?? response?.data;
  if (!Array.isArray(list)) return;
  const msg = list.find(
    (m) =>
      m.message_id === mid &&
      m.message_type !== "user" &&
      Number(m.status) === 0,
  );
  if (!Array.isArray(msg?.content)) return;
  for (const e of [...msg.content].reverse()) {
    if (
      e.type !== "tool-content" ||
      e.toolName !== "gen_and_render_html" ||
      e.toolStatus !== "success" ||
      !Array.isArray(e.content)
    )
      continue;
    for (const tab of e.content) {
      const match = String(tab.text).match(
        /type=html-file(?:&amp;|&)fileId=([a-zA-Z0-9_-]{1,120})(?=['"&\s]|$)/,
      );
      if (match) return match[1];
    }
  }
}
export function draftFile(files, prefix, followUp) {
  const html = files.filter((f) => /\.html?$/i.test(f.name));
  const scoped = html.filter((f) => f.name.startsWith(prefix));
  if (scoped.length === 1) return scoped[0];
  if (followUp) return;
  const candidates = html.filter((f) =>
    /dashboard|report|analysis|看板|报告/i.test(f.name),
  );
  return candidates.length === 1
    ? candidates[0]
    : html.length === 1
      ? html[0]
      : undefined;
}
export async function readDashboard(file, signal: AbortSignal, previous?: any) {
  if (!file?.fileUrl) return;
  const u = new URL(file.fileUrl);
  if (
    u.protocol !== "https:" ||
    !allowed.has(u.hostname) ||
    u.port ||
    u.username ||
    u.password ||
    !normalizeName(file.name)
  )
    return;
  const old = previous?.path === file.path ? previous : null;
  const res = await fetch(u, {
    credentials: "omit",
    redirect: "error",
    signal,
    headers: old?.etag ? { "If-None-Match": old.etag } : {},
  });
  if (res.status === 304) return old;
  const bytes = Number(res.headers.get("content-length"));
  if (
    !res.ok ||
    !(bytes > 0 && bytes <= 700000) ||
    (res.headers.get("content-encoding") &&
      !/^identity$/i.test(res.headers.get("content-encoding")))
  ) {
    await res.body?.cancel();
    return;
  }
  const raw = await res.arrayBuffer();
  if (raw.byteLength !== bytes) return;
  const html = new TextDecoder("utf-8", { fatal: true }).decode(raw);
  if (
    !/<html[\s>]/i.test(html) ||
    !/<\/html\s*>/i.test(html) ||
    /q-signature=|x-cos-security-token=|domery_sk_/i.test(html)
  )
    return;
  return { path: file.path, etag: res.headers.get("etag"), html };
}
function normalizeName(name) {
  return (
    typeof name === "string" && /\.html?$/i.test(name) && !/[\/\\]/.test(name)
  );
}
export async function fetchDashboard(api, id, mid, signal) {
  const ref = reportRef(await api.listMessages(id, false), mid);
  if (!ref) return {};
  const files = normalizeWorkspaceFiles(await api.workspaceFiles(id)).filter(
    (f) => f.name === ref + ".html",
  );
  if (files.length !== 1) return {};
  const result = await readDashboard(files[0], signal);
  return result ? { html: result.html } : {};
}
