import { setTimeout as sleep } from "node:timers/promises";
import { tracker } from "./progress.ts";
import { createHash } from "node:crypto";
import type { continuations } from "./resume.ts";
const fingerprint = (v: string) =>
  createHash("sha256").update(v.trim()).digest("hex");
let rejected = "";
import { fetchDashboard } from "./dashboard.ts";
import { loadChart } from "./source.ts";
import { language } from "./language.ts";
import { summarize } from "./summary.ts";
import { readFile } from "node:fs/promises";
import { DomeryApiError, makeDomeryApi } from "./api.ts";
import { base, settings } from "./config.ts";
import { start, inspect, valid } from "./stock.ts";
import type { account } from "./account.ts";
export function client(signal?: AbortSignal) {
  return readFile(settings.tokenFile, "utf8")
    .catch(() => "")
    .then((raw) => {
      const token = raw.trim();
      if (!token) throw new DomeryApiError("auth", "Missing credentials");
      return makeDomeryApi(
        {
          apiUrl: base + "/external/abi_shakespeare/openapi/open/skills",
          timeoutMs: 30000,
          token,
        },
        fetch,
        signal,
        () => {
          rejected = fingerprint(token);
        },
      );
    });
}
export function failure(e: unknown) {
  if (e instanceof DomeryApiError) {
    if (e.kind === "permission") return "permission";
    if (e.kind === "auth") return "login";
  }
  return "error";
}
export async function launch(
  q: string,
  id?: string,
  signal?: AbortSignal,
  lang?: "zh" | "en",
) {
  return start(await client(signal), q, id, lang);
}
export async function status(id: string, mid: string, signal?: AbortSignal) {
  const result = await inspect(await client(signal), id, mid);
  if (result.state !== "ready" || !result.content) return result;
  try {
    const summary = summarize(result.content);
    const charts = await Promise.all(
      summary.charts.map((c) => loadChart(c, signal)),
    );
    return { state: "ready", summary: { ...summary, charts } };
  } catch {
    return {
      state: "ready",
      summary: { title: "", dates: "", lead: "", grid: [], charts: [] },
    };
  }
}
function json(value: unknown, code = 200) {
  return Response.json(value, {
    status: code,
    headers: { "cache-control": "no-store" },
  });
}
export function handlers(
  auth: ReturnType<typeof account>,
  active = new Map<string, () => unknown>(),
  pending?: ReturnType<typeof continuations>,
) {
  // Reuse the regular per-analysis file tracker. A read-only status check
  // cannot start a task. Scope previews to the exact receipt and message.
  const previews = new Map<string, ReturnType<typeof tracker>>();
  return async (request: Request) => {
    if (
      request.method !== "POST" ||
      !request.headers.get("content-type")?.startsWith("application/json")
    )
      return json({}, 415);
    try {
      const { action, id, mid, locale, callId, ticket } = await request.json();
      if (action === "progress" && typeof callId === "string")
        return json(active.get(callId)?.() ?? {});
      if (action === "login") return json(await auth.login(language(locale)));
      if (action === "account") {
        const current = await auth.status();
        if (
          current.signedIn &&
          rejected &&
          fingerprint(await readFile(settings.tokenFile, "utf8")) === rejected
        )
          return json({
            signedIn: false,
            status: current.status === "pending" ? "pending" : "expired",
          });
        return json(current);
      }
      if (pending && (action === "resume" || action === "receipt"))
        return json(await pending.resolve(ticket, action === "resume"));

      if (!valid(id) || !valid(mid)) return json({}, 400);
      if (action === "dashboard") {
        const signal = AbortSignal.any([
          request.signal,
          AbortSignal.timeout(14000),
        ]);
        return json(
          await fetchDashboard(await client(signal), id, mid, signal),
        );
      }
      if (action === "status") {
        const result = await status(id, mid, request.signal);
        if (!pending || !ticket) return json(result);
        if (result.state !== "ready" && result.state !== "pending")
          return json(result);
        const receipt = await pending.resolve(ticket, false);
        if (
          !("id" in receipt) ||
          receipt.id !== id ||
          receipt.mid !== mid ||
          !receipt.prefix
        )
          return json(result);
        let task = previews.get(ticket);
        if (result.state === "ready") {
          // A reopened card can see ready on its first poll. Only read files
          // belonging to this submission, never those from a later follow-up.
          const final = task ?? tracker(id, false, receipt.prefix, true);
          // Concurrent history restores can lose an inventory or file read.
          // Retry reads only. Never replay the analysis or reset its clock.
          for (let attempt = 0; attempt < 4; attempt++) {
            if (attempt)
              await sleep(550 * 2 ** attempt + Math.random() * 900, undefined, {
                signal: request.signal,
              });
            await final.tick(client, request.signal, true);
            const files = final.finalFiles();
            if (
              final.snapshot().preview.market ||
              (files &&
                !files.some((f) => f.name === receipt.prefix + "daily.csv"))
            )
              break;
          }
          previews.delete(ticket);
          return json({
            ...result,
            ...(!final.snapshot().preview.market &&
            (!final.finalFiles() ||
              final
                .finalFiles()
                ?.some((f) => f.name === receipt.prefix + "daily.csv"))
              ? { chartUnavailable: true }
              : {}),
            preview: final.snapshot().preview,
            finishedAt: task
              ? await pending.finish(ticket, id, mid)
              : receipt.finishedAt,
          });
        }
        if (!task) {
          task = tracker(id, false, receipt.prefix, !!receipt.followUp);
          previews.set(ticket, task);
          // Drop inactive snapshots even if a chat was closed mid-analysis.
          setTimeout(() => {
            if (previews.get(ticket) === task) previews.delete(ticket);
          }, 15 * 60_000).unref();
        }
        void task.tick(client, AbortSignal.timeout(7000));
        const { preview, html } = task.snapshot();
        return json({ ...result, preview, html });
      }
      return json({}, 400);
    } catch (e) {
      return json(
        { state: failure(e) },
        failure(e) === "login" ? 401 : failure(e) === "permission" ? 403 : 502,
      );
    }
  };
}
