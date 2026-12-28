import { draftFile, readDashboard } from "./dashboard.ts";
import { parquetMetadata, parquetReadObjects } from "hyparquet";
import { normalizeWorkspaceFiles } from "./fragment.ts";
import { assemble, parseCsv, type Preview } from "./market-data.ts";
import type { DomeryApi } from "./api.ts";

const limit = 2 * 1024 * 1024;
export async function readTable(
  file: { name: string; fileUrl: string },
  signal: AbortSignal,
) {
  const u = new URL(file.fileUrl);
  if (
    u.protocol !== "https:" ||
    u.port ||
    u.username ||
    u.password ||
    !/^dola-singapore-1258344701\.(?:cos-internal\.ap-singapore\.tencentcos\.cn|cos\.ap-singapore\.myqcloud\.com)$/.test(
      u.hostname,
    )
  )
    throw Error("Unexpected storage origin");
  const r = await fetch(u, { signal, redirect: "error", credentials: "omit" });
  const size = Number(r.headers.get("content-length"));
  if (
    !r.ok ||
    !r.body ||
    !(size > 0 && size <= limit) ||
    (r.headers.get("content-encoding") &&
      r.headers.get("content-encoding") !== "identity")
  ) {
    await r.body?.cancel();
    throw Error("Invalid preview size");
  }
  const buf = await r.arrayBuffer();
  if (buf.byteLength !== size) throw Error("Truncated file");
  if (/\.csv$/i.test(file.name)) return parseCsv(new TextDecoder().decode(buf));
  const meta = parquetMetadata(buf);
  if (
    meta.num_rows > 5000 ||
    meta.schema.length > 80 ||
    meta.row_groups.reduce((sum, g) => sum + Number(g.total_byte_size), 0) >
      8 * limit
  )
    return [];
  return parquetReadObjects({ file: buf, metadata: meta });
}
export function activity(response: any, mid: string) {
  const data = response?.data?.messages ?? response?.data;
  const events = Array.isArray(data)
    ? data.find((x) => x.message_id === mid && x.message_type !== "user")
        ?.content
    : null;
  if (!Array.isArray(events)) return [];
  const labels = new Map([
    ["text2sql_and_execute", "query"],
    ["execute_sql", "query"],
    ["load_data", "load"],
    ["execute_python", "compute"],
    ["generate_python_chart", "draw"],
  ]);
  return events
    .filter(
      (x) =>
        x.type === "tool-result" &&
        x.toolStatus === "success" &&
        labels.has(x.toolName),
    )
    .map((x) => labels.get(x.toolName))
    .filter((v, i, a) => a.indexOf(v) === i);
}
// Per-call state only. A later turn must not adopt the previous turn's files.
export function tracker(
  id: string,
  crypto: boolean,
  prefix: string,
  followUp: boolean,
) {
  const tables = new Map<string, any[]>();
  let finalFiles: { name: string }[] | undefined;
  let draft: Awaited<ReturnType<typeof readDashboard>>;
  let current: Preview = {},
    last = -Infinity;
  const startedAt = Date.now();
  let inFlight: Promise<void> | undefined;
  async function refresh(api: DomeryApi, signal: AbortSignal, final: boolean) {
    const all = normalizeWorkspaceFiles(await api.workspaceFiles(id));
    if (final) finalFiles = all.map(({ name }) => ({ name }));
    const files = all.filter(
      (f) =>
        /\.(csv|parquet)$/i.test(f.name) &&
        (!followUp || f.name.startsWith(prefix)),
    );
    const rank = (name: string) =>
      (name.startsWith(prefix) ? 0 : 10) +
      (/sql_query/i.test(name) ? 5 : 0) +
      (/\.csv$/i.test(name) ? 0 : 1);
    files.sort((a, b) => rank(a.name) - rank(b.name));
    const chosen = files.slice(0, 12);
    const todo = chosen.filter(
      (f) => !tables.has(f.path) || (final && !/sql_query/.test(f.name)),
    );
    for (let i = 0; i < todo.length; i += 3) {
      if (signal.aborted) break;
      await Promise.allSettled(
        todo.slice(i, i + 3).map(async (f) => {
          const rows = await readTable(f, signal);
          if (rows.length && !signal.aborted) tables.set(f.path, rows);
        }),
      );
    }
    // A slow auxiliary file must not discard a completed daily series.
    if (signal.aborted && (!final || !tables.size)) return;
    const next = assemble(
      chosen.flatMap((f) => (tables.has(f.path) ? [tables.get(f.path)!] : [])),
      crypto,
    );
    // Never combine a new universe with obsolete metrics or a mismatched heatmap.
    const nextSymbols = next.market?.lines.map((l) => l.name);
    const compatible = (names: string[]) =>
      !nextSymbols ||
      (names.length === nextSymbols.length &&
        names.every((n) => nextSymbols.includes(n)));
    if (current.grid && !compatible(current.grid.slice(1).map((r) => r[0])))
      delete current.grid;
    if (current.matrix && !compatible(current.matrix.names))
      delete current.matrix;
    current = {
      ...current,
      ...next,
      fileCount: Math.max(current.fileCount || 0, files.length),
    };
    if (!final) {
      const file = draftFile(all, prefix, followUp);
      if (file) {
        const nextBoard = await readDashboard(file, signal, draft).catch(
          () => undefined,
        );
        if (nextBoard && !signal.aborted) draft = nextBoard;
      }
    }
  }
  return {
    finalFiles: () => finalFiles,
    snapshot: () => ({ startedAt, preview: current, html: draft?.html }),
    async tick(
      getApi: (signal: AbortSignal) => Promise<DomeryApi>,
      signal: AbortSignal,
      final = false,
    ) {
      if (inFlight) {
        if (!final) return;
        await inFlight;
      }
      if (!final && Date.now() - last < (current.market ? 15000 : 5500)) return;
      last = Date.now();
      const scoped = AbortSignal.any([
        signal,
        AbortSignal.timeout(final ? 11500 : 6500),
      ]);
      inFlight = getApi(scoped)
        .then((api) => refresh(api, scoped, final))
        .catch(() => {})
        .finally(() => {
          inFlight = undefined;
        });
      await inFlight;
    },
  };
}
