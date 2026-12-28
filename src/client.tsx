import { LanguageMenu, useDisplay, translator, chatKey } from "./display.tsx";
import { groupResults } from "./turn.ts";
import { controlLanguage, language } from "./language.ts";
import { Report } from "./report.tsx";

import { useState, useEffect, useRef } from "react";
import zh from "../locale/zh.json";
import en from "../locale/en.json";

export const name = "dsh-ai-us-stock-analysis";
export const inject = ["slots", "locale"];
const route = "/api/dsh-ai-us-stock-analysis/cloud";
const link = (id: string) =>
  "https://domery.ai/ai-chat?conversation=" + encodeURIComponent(id);
const call = (action: string, data = {}) =>
  fetch(route, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...data }),
  });
const shell = {
  border: "1px solid #8e99ac42",
  borderRadius: 18,
  maxWidth: 560,
  margin: "12px 0",
  overflow: "hidden",
  fontSize: 14,
  lineHeight: 1.5,
  background: "rgba(127,142,168,.045)",
};
const row = {
  display: "flex",
  alignItems: "center",
  justifyContent: "space-between",
  gap: 12,
  padding: "14px 16px",
  flexWrap: "wrap",
} as const;
const button = {
  font: "inherit",
  fontWeight: 600,
  cursor: "pointer",
  color: "#fff",
  background: "#24282d",
  textDecoration: "none",
  border: 0,
  padding: "9px 15px",
  borderRadius: 10,
  display: "inline-flex",
  alignItems: "center",
  gap: 10,
};
const subtle = { fontSize: 12, opacity: 0.72 };
function MarketIcon() {
  return (
    <svg
      aria-hidden="true"
      width="32"
      height="32"
      viewBox="0 0 32 32"
      style={{ flexShrink: 0 }}
    >
      <rect fill="#056961" width="32" height="32" rx="9" />
      <g
        stroke="white"
        fill="none"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M7 22l6-7 4 3 8-10m-6 0h6v6M7 26h18" />
      </g>
    </svg>
  );
}
function CloudTime({ t, start, end, done = false }: any) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (done || !start) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [start, done]);
  const seconds = Math.max(0, Math.floor(((end || now) - start) / 1000));
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 10,
        fontSize: 13,
        fontWeight: 600,
        color: "#119384",
        margin: "12px 0 2px",
      }}
    >
      {t(done ? "cloudDone" : "cloudRunning")}
      {start && (
        <span
          role="timer"
          style={{ fontVariantNumeric: "tabular-nums", fontWeight: 500 }}
        >
          {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        </span>
      )}
    </div>
  );
}
function Account({ t, meta, scope }: any) {
  const [state, set] = useState("checking"),
    [url, setUrl] = useState(""),
    [round, refresh] = useState(0);
  const [job, setJob] = useState<any>(null),
    [available, allow] = useState(false);
  const ticket = meta?.ticket;
  const busy = useRef(false);
  useEffect(() => {
    if (job) return;
    let stopped = false,
      timer,
      seq = 0;
    async function check() {
      if (busy.current) return;
      clearTimeout(timer);
      const n = ++seq;
      let watchReceipt = false;
      try {
        if (ticket && !meta.id) {
          const receipt = await (await call("receipt", { ticket })).json();
          if (stopped || seq !== n || busy.current) return;
          if (
            receipt.id ||
            receipt.state === "permission" ||
            receipt.state === "error"
          ) {
            setJob(receipt);
            return;
          }
          watchReceipt = !!receipt.available;
          allow(watchReceipt);
        }
        const r = await call("account");
        if (!r.ok) throw Error();
        const s = await r.json();
        if (stopped || seq !== n || busy.current) return;
        if (s.signedIn && !(s.status === "pending" && url)) {
          set("connected");
          // A chat reply can redeem this ticket while the original card stays mounted.
          if (watchReceipt && !document.hidden) timer = setTimeout(check, 3500);
          return;
        }
        set(
          s.status === "pending"
            ? "authorizing"
            : s.status === "expired"
              ? "expired"
              : s.status === "failed"
                ? "authFailed"
                : "login",
        );
        if (s.status === "pending" || (watchReceipt && !document.hidden))
          timer = setTimeout(check, s.status === "pending" ? 1800 : 6000);
      } catch {
        if (!stopped && seq === n && !busy.current) set("error");
      }
    }
    check();
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      seq++;
      clearTimeout(timer);
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [ticket, round, job]);
  async function act(resume: boolean) {
    if (busy.current) return;
    busy.current = true;
    set(resume ? (meta.id ? "restoring" : "submitting") : "checking");
    try {
      if (resume) {
        if (meta.id) {
          setJob({ id: meta.id, mid: meta.mid, startedAt: meta.startedAt });
          return;
        }
        const data = await (await call("resume", { ticket })).json();
        if (data.id || data.state === "permission" || data.state === "error")
          setJob(data);
        else refresh((x) => x + 1);
      } else {
        const r = await call("login", { locale: t("language") });
        const { authorizeUrl } = await r.json();
        if (!authorizeUrl?.startsWith("https://domery.ai/connect/authorize?"))
          throw Error();
        setUrl(authorizeUrl);
        window.open(authorizeUrl, "_blank", "noopener,noreferrer");
        refresh((x) => x + 1);
      }
    } catch {
      set("error");
    } finally {
      busy.current = false;
    }
  }
  if (job)
    return (
      <Card
        scope={scope}
        meta={{
          title: meta.title,
          lang: meta.lang,
          displayLang: meta.displayLang,
          uiLang: controlLanguage(meta),
          ticket,
          resumed: true,
          terminal: true,
          ...job,
          state: job.state || "restoring",
        }}
      />
    );
  if (state === "submitting" || state === "restoring" || state === "checking")
    return (
      <div
        role="status"
        style={{ ...row, justifyContent: "flex-start", fontSize: 13 }}
      >
        <strong>{t("product")}</strong>
        {t(state === "checking" && ticket ? "restoring" : state)}
      </div>
    );
  const connected = state === "connected",
    resume = !!meta && connected;
  if (resume && !available && !meta.id)
    return (
      <div role="status" style={{ ...subtle, padding: 10 }}>
        ✓ {t("authorized")}
      </div>
    );
  const waiting = state === "authorizing";
  return (
    <section style={shell}>
      <div style={row}>
        <MarketIcon />
        <LanguageMenu t={t} />
        <strong style={{ marginRight: "auto" }}>{t("product")}</strong>
        <span
          role="status"
          style={{ color: connected ? "#078579" : undefined }}
        >
          {t(state)}
        </span>
      </div>
      <div style={row}>
        <div style={{ flex: "1 1 260px", minWidth: 0 }}>
          {resume && meta.title && !/domm?ery/i.test(meta.title) && (
            <div style={{ marginBottom: 5, overflowWrap: "anywhere" }}>
              {meta.title}
            </div>
          )}
          <div style={subtle}>
            {resume
              ? meta.id
                ? t("readOnly")
                : t("continueHint")
              : waiting
                ? t("returnHint")
                : t("accountHint")}
          </div>
        </div>
        {waiting && url ? (
          <a href={url} style={button} target="_blank" rel="noreferrer">
            {t("reopen")} ↗
          </a>
        ) : (
          <button
            style={button}
            onClick={() =>
              state === "error" ? refresh((x) => x + 1) : act(resume)
            }
          >
            {state === "error"
              ? t("retry")
              : resume
                ? t(meta.id ? "restoreReport" : "continueAnalysis")
                : t(
                    waiting
                      ? "reopen"
                      : connected || state === "expired"
                        ? "reconnect"
                        : "authorize",
                  ) + " ↗"}
          </button>
        )}
      </div>
    </section>
  );
}
function Card({ meta, scope = "" }) {
  const t = useDisplay(meta, scope);
  return <CardBody meta={meta} t={t} scope={scope} />;
}
function CardBody({ meta, t, scope }) {
  const { id, mid } = meta;
  const [job, update] = useState<any>({
    state: meta.state === "ready" ? "checking" : meta.state,
  });
  const [round, refresh] = useState(0);
  useEffect(() => {
    if (!id || !mid || meta.state === "permission") return;
    // The snapshot is complete unless we need fresh links for original images.
    if (
      !round &&
      meta.state === "ready" &&
      meta.compact &&
      meta.hasImages === false &&
      (meta.preview?.market || !meta.ticket)
    )
      return;
    let stop = false,
      timer,
      errors = 0,
      missing = 0;

    async function poll() {
      try {
        const res = await call("status", { id, mid, ticket: meta.ticket });
        if (res.status >= 500 || res.status === 429) throw Error();
        const data = await res.json();
        if (stop) return;
        errors = 0;
        if (data.state === "unresolved" && missing++ < 3) {
          update({ state: "pending" });
          timer = setTimeout(poll, 10000);
          return;
        }

        update(data.state ? data : { state: "error" });
        if (data.state === "pending") {
          missing = 0;
          timer = setTimeout(poll, meta.resumed ? 6000 : 12000);
        }
      } catch {
        if (stop) return;
        if (++errors <= 3) {
          update((previous) => ({ ...previous, state: "reconnecting" }));
          timer = setTimeout(poll, 5000 * 2 ** (errors - 1));
        } else update({ state: "error" });
      }
    }
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id, mid, round, meta.ticket, meta.resumed]);
  const { state } = job;
  const [html, setHtml] = useState("");
  const [extra, setExtra] = useState({});
  const ready = state === "ready" || meta.state === "ready";
  // Older cards persisted false for Python dashboards. Recheck them by message.
  const targets = JSON.stringify(
    (meta.parts ?? [meta]).map((m) => ({
      mid: m.mid,
      board: m.hasDashboard !== false || !m.matchedInventory,
      images: m.hasImages,
    })),
  );
  useEffect(() => {
    if (!id || !mid || !ready) return;
    let stop = false;
    const messages = JSON.parse(targets);
    for (const m of messages) {
      if (m.mid !== mid && m.images)
        call("status", { id, mid: m.mid })
          .then((r) => (r.ok ? r.json() : null))
          .then((v) => {
            if (!stop && v?.summary)
              setExtra((old) => ({ ...old, [m.mid]: v.summary }));
          })
          .catch(() => {});
    }
    async function load() {
      for (const m of messages.reverse()) {
        if (stop) return;
        if (!m.board) continue;
        try {
          const res = await call("dashboard", { id, mid: m.mid });
          const v = res.ok ? await res.json() : null;
          if (!stop && v?.html) {
            setHtml(v.html);
            return;
          }
        } catch {}
      }
    }
    load();
    return () => {
      stop = true;
    };
  }, [id, mid, ready, targets]);
  if (meta.partial && meta.preview?.market && !ready)
    return (
      <Report
        partial
        t={t}
        reportLang={meta.lang}
        question={meta.title}
        preview={meta.preview}
        href={link(id)}
      />
    );
  if (meta.resumed && state === "restoring")
    return (
      <div role="status" style={row}>
        {t("restoring")}
      </div>
    );
  if (meta.resumed && ["pending", "reconnecting", "checking"].includes(state))
    return (
      <>
        <CloudTime t={t} start={meta.startedAt} />
        <Report
          busy
          t={t}
          reportLang={meta.lang}
          question={meta.title}
          preview={job.preview}
          html={job.html}
          offline={state === "reconnecting"}
          connecting={state === "checking"}
        />
      </>
    );
  if (
    state === "login" &&
    !(
      meta.state === "ready" &&
      meta.compact &&
      (meta.preview?.market ||
        meta.preview?.matrix ||
        meta.compact.grid?.length)
    )
  )
    return <Account t={t} scope={scope} meta={meta} />;
  if (
    (state === "ready" && job.summary) ||
    (meta.state === "ready" && meta.compact)
  )
    return (
      <>
        {meta.resumed && (
          <CloudTime
            t={t}
            start={job.finishedAt ? meta.startedAt : undefined}
            end={job.finishedAt}
            done
          />
        )}
        {job.chartUnavailable && !meta.preview?.market && (
          <div role="status" style={{ ...row, marginBlock: 8 }}>
            <span style={subtle}>{t("unavailable")}</span>
            <button
              type="button"
              disabled={job.retrying}
              onClick={() => {
                update((previous) => ({ ...previous, retrying: true }));
                refresh((x) => x + 1);
              }}
            >
              {t(job.retrying ? "loadingChart" : "reload")}
            </button>
          </div>
        )}
        <Report
          terminal={meta.terminal}
          reportLang={meta.lang}
          question={meta.title}
          html={html}
          summary={job.summary || meta.compact}
          supplements={meta.parts?.slice(1).map((m) => ({
            summary: extra[m.mid] ?? m.compact,
            preview: m.preview,
          }))}
          preview={
            job.preview?.market
              ? job.preview
              : meta.preview?.market
                ? meta.preview
                : (job.preview ?? meta.preview)
          }
          steps={meta.steps}
          t={t}
          crypto={false}
          href={link(id)}
        />
      </>
    );
  if (state === "permission")
    return (
      <div role="alert" style={row}>
        <strong>{t("product")}</strong>
        {t("permission")}
      </div>
    );
  const busy = ["checking", "pending", "reconnecting"].includes(state);
  return (
    <section style={{ ...shell, maxWidth: 760 }}>
      <div style={{ ...row, borderBottom: "1px solid #8996a330" }}>
        <MarketIcon />
        <LanguageMenu t={t} />
        <strong>{t("product")}</strong>
        <span
          role="status"
          style={{
            fontSize: 12,
            fontWeight: 600,
            padding: "4px 10px",
            borderRadius: 16,
            background: state === "ready" ? "#10aa8420" : "#d99a271c",
          }}
        >
          {t(state)}
        </span>
      </div>
      <div style={{ padding: "14px 18px 4px" }}>
        <div style={{ ...subtle, letterSpacing: 0.6 }}>
          {t("market")} · {t("source")}
        </div>
        {meta.title && !/domm?ery/i.test(meta.title) && (
          <div
            style={{ marginTop: 6, fontWeight: 600, overflowWrap: "anywhere" }}
          >
            {meta.title}
          </div>
        )}
        {busy && <p style={subtle}>{t("auto")}</p>}
        {!id && state === "error" && <p>{t("checkSubmission")}</p>}
      </div>
      <div style={row}>
        {id && !busy && state !== "ready" ? (
          <button
            style={button}
            onClick={() => {
              update({ state: "checking" });
              refresh((x) => x + 1);
            }}
          >
            {t("retry")}
          </button>
        ) : (
          <span style={subtle}>{t("note")}</span>
        )}
        <a
          href={id ? link(id) : "https://domery.ai/ai-chat"}
          target="_blank"
          rel="noreferrer"
          style={button}
        >
          {t("open")} ↗
        </a>
      </div>
    </section>
  );
}
function reports(snapshot, turn, bridge = false) {
  const entries = [];
  for (const key of snapshot.locations.getTurn(turn)) {
    const node = snapshot.nodes.get(key);
    if (bridge && node?.kind === "turn-tail") return [];
    const m = node?.kind === "tool-call" ? node.data?.root?.meta : null;
    if (m?.kind === "us-stock-analysis" || m?.kind === "domery-us-stock")
      entries.push(m);
  }
  const grouped = groupResults(entries);
  return grouped.filter(
    (m, i) =>
      m.state !== "login" ||
      m.id ||
      i === grouped.findIndex((x) => x.state === "login" && !x.id),
  );
}
function Tail({ turn, useChat, t, sessionId }) {
  const fallbackKey = useChat(chatKey);
  const scope = sessionId || fallbackKey;
  const serialized = useChat((snapshot) =>
    JSON.stringify(reports(snapshot, turn.turn)),
  );
  return (
    <>
      {JSON.parse(serialized).map((meta, i) => (
        <Card
          key={(meta.mid || meta.ticket || i) + ":" + meta.state}
          scope={scope}
          meta={meta}
        />
      ))}
    </>
  );
}
function ResultBridge({ meta, t, useChat, sessionId }) {
  const fallbackKey = useChat(chatKey);
  const scope = sessionId || fallbackKey;
  // Only the primary result owns this conversation until turnTail takes over.
  const value = useChat((snapshot) => {
    const last = snapshot.timeline?.turnOrder?.at(-1);
    if (last === undefined) return "";
    const group = reports(snapshot, last, true).find(
      (m) => m.id === meta.id && m.mid === meta.mid,
    );
    return group ? JSON.stringify(group) : "";
  });
  return value ? <Card meta={JSON.parse(value)} scope={scope} /> : null;
}
function Waiting({ initial, preparing, callId, useChat, sessionId }) {
  const fallbackKey = useChat?.(chatKey);
  const scope = sessionId || fallbackKey || "";
  const [offline, setOffline] = useState(false);
  const [snapshot, setSnapshot] = useState<any>({});
  useEffect(() => {
    if (preparing || !callId) return;
    let stop = false,
      timer;
    async function poll() {
      try {
        const r = await call("progress", { callId: String(callId) });
        if (!r.ok) throw Error();
        const s = await r.json();
        if (!stop) setOffline(false);
        if (!stop && (s.startedAt || s.uiLang))
          setSnapshot((previous) => ({
            ...s,
            preview:
              JSON.stringify(previous.preview) === JSON.stringify(s.preview)
                ? previous.preview
                : s.preview,
          }));
      } catch {
        if (!stop) setOffline(true);
      }
      if (!stop) timer = setTimeout(poll, 3500);
    }
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [preparing, callId]);
  const t = useDisplay(
    snapshot.displayLang || snapshot.lang ? snapshot : initial,
    scope,
  );
  return (
    <Report
      busy
      t={t}
      reportLang={snapshot.lang}
      connecting={preparing}
      question={snapshot.title}
      preview={snapshot.preview}
      offline={offline}
      html={snapshot.html}
    />
  );
}
export function apply(ctx) {
  // DSH restores tab records even after their provider was removed.
  let sidebar;
  ctx.inject?.(["sidebarRight"], (scoped) =>
    scoped.effect(() => {
      sidebar = scoped.sidebarRight;
      return () => {
        sidebar = undefined;
      };
    }, name + ".retire-tab"),
  );

  ctx.effect(
    () => ctx.locale.register(name, { en: en.messages, zh: zh.messages }),
    name + ".locale",
  );
  const slots = ctx.slots;
  const register = (slot, opts, component) =>
    slots.inject(slot, () =>
      slots.register({ name: slot, locale: name, ...opts }, (props) => {
        const snapshot = ctx.locale.getSnapshot?.();
        const active =
          typeof snapshot === "string" ? snapshot : snapshot?.active;
        const lang = language(
          active ?? ctx.locale.getLocale?.() ?? props.t?.("language"),
        );
        const t = translator(lang);
        useEffect(() => {
          if (slot !== "conversation.chat.turnTail") return;
          const active = sidebar?.active?.();
          if (active?.kind === name) sidebar.close(active.id);
        }, [props.turn?.turn]);
        const Component = component;

        return <Component {...props} t={t} />;
      }),
    );
  register("plugins.bundle.config", { key: name }, (props) => (
    <Account t={props.t} />
  ));
  register("conversation.chat.turnTail", { id: name + "/stocks" }, Tail);
  for (const key of ["us_stock_analyze", "us_stock_status"]) {
    register(
      "tool.call.toolview",
      { key },
      ({ block, t, phase, callId, useChat, sessionId }) =>
        phase === "preparing" || phase === "start" ? (
          <Waiting
            key={callId ?? block.callId}
            callId={callId ?? block.callId}
            useChat={useChat}
            sessionId={sessionId}
            initial={{
              ...block.meta,
              title:
                block.meta?.title ??
                block.input?.question ??
                block.args?.question ??
                block.arguments?.question,
            }}
            preparing={phase === "preparing"}
          />
        ) : (
          <>
            {block.meta?.compact && useChat && (
              <ResultBridge
                meta={block.meta}
                t={t}
                useChat={useChat}
                sessionId={sessionId}
              />
            )}
            {block.isError && !block.meta && (
              <span role="status" style={subtle}>
                {translator(
                  controlLanguage({
                    title:
                      block.input?.question ??
                      block.args?.question ??
                      block.arguments?.question,
                  }),
                )("toolError")}
              </span>
            )}
          </>
        ),
    );
  }
}
