import { language } from "./language.ts";
import { Report } from "./report.tsx";

import { useState, useEffect } from "react";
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
function Account({ t, force = false, onDone }) {
  const [state, set] = useState("checking"),
    [url, setUrl] = useState("");
  useEffect(() => {
    let stop = false,
      timer;
    async function check() {
      try {
        const r = await call("account");
        if (!r.ok) throw Error();
        const s = await r.json();
        if (stop) return;
        if (s.status === "pending") {
          set("authorizing");
          timer = setTimeout(check, 2500);
        } else if (s.signedIn && (!force || url)) {
          set("connected");
          if (url) onDone?.();
        } else set("login");
      } catch {
        if (!stop) set("error");
      }
    }
    check();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [url]);
  async function begin() {
    try {
      set("checking");
      const r = await call("login", { locale: t("language") });
      const { authorizeUrl } = await r.json();
      if (!authorizeUrl?.startsWith("https://domery.ai/connect/authorize?"))
        throw Error();
      setUrl(authorizeUrl);
      set("authorizing");
      window.open(authorizeUrl, "_blank", "noopener,noreferrer");
    } catch {
      set("error");
    }
  }
  return (
    <section style={shell}>
      <div style={row}>
        <MarketIcon />
        <strong style={{ marginRight: "auto" }}>{t("product")}</strong>
        <span>{t(state)}</span>
      </div>
      <div style={row}>
        <div style={{ maxWidth: 300, ...subtle }}>{t("accountHint")}</div>
        {state === "authorizing" && url ? (
          <a href={url} style={button} target="_blank" rel="noreferrer">
            {t("authorize")} ↗
          </a>
        ) : (
          <button
            style={button}
            disabled={state === "checking"}
            onClick={begin}
          >
            {t(state === "connected" ? "reconnect" : "authorize")} ↗
          </button>
        )}
      </div>
    </section>
  );
}
function Card({ meta, t }) {
  const { id, mid } = meta;
  const [job, update] = useState<any>({
    state: meta.state === "ready" ? "checking" : meta.state,
  });
  const [round, refresh] = useState(0);
  useEffect(() => {
    if (!id || !mid) return;
    let stop = false,
      timer,
      errors = 0,
      missing = 0;
    const since = Date.now();
    async function poll() {
      try {
        const res = await call("status", { id, mid });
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
          if (Date.now() - since < 1200000) timer = setTimeout(poll, 12000);
          else update({ state: "paused" });
        }
      } catch {
        if (stop) return;
        if (++errors <= 3) {
          update({ state: "reconnecting" });
          timer = setTimeout(poll, 5000 * 2 ** (errors - 1));
        } else update({ state: "error" });
      }
    }
    poll();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [id, mid, round]);
  const { state } = job;
  if (state === "login")
    return (
      <Account
        t={t}
        force
        onDone={() => {
          update({ state: id ? "checking" : "authorized" });
          if (id) refresh((x) => x + 1);
        }}
      />
    );
  if (state === "ready" && job.summary)
    return (
      <Report
        summary={job.summary}
        t={t}
        crypto={false}
        href={link(id)}
        icon={<MarketIcon />}
      />
    );
  const busy = ["checking", "pending", "reconnecting"].includes(state);
  return (
    <section style={{ ...shell, maxWidth: 760 }}>
      <div style={{ ...row, borderBottom: "1px solid #8996a330" }}>
        <MarketIcon />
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
        {busy && (
          <div style={{ margin: "14px 0" }}>
            <progress
              style={{ width: "100%", height: 5, accentColor: "#159779" }}
            />
            <p style={subtle}>{t("auto")}</p>
          </div>
        )}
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
function Tail({ turn, useChat, t }) {
  const serialized = useChat((snapshot) => {
    const items = new Map();
    for (const key of snapshot.locations.getTurn(turn.turn)) {
      const node = snapshot.nodes.get(key);
      const m = node?.kind === "tool-call" ? node.data?.root?.meta : null;
      if (m?.kind === "us-stock-analysis" || m?.kind === "domery-us-stock")
        items.set(m.mid || key, m);
    }
    return JSON.stringify([...items.values()]);
  });
  return (
    <>
      {JSON.parse(serialized).map((meta, i) => (
        <Card key={meta.mid || i} t={t} meta={meta} />
      ))}
    </>
  );
}
export function apply(ctx) {
  ctx.effect(
    () => ctx.locale.register(name, { en: en.messages, zh: zh.messages }),
    name + ".locale",
  );
  const slots = ctx.slots;
  const register = (slot, opts, component) =>
    slots.inject(slot, () =>
      slots.register({ name: slot, locale: name, ...opts }, (props) => {
        const snapshot = ctx.locale.getSnapshot?.() ?? ctx.locale.getLocale?.();
        const active =
          typeof snapshot === "string" ? snapshot : snapshot?.active;
        const lang = language(active ?? props.t?.("language"));
        const messages = lang === "zh" ? zh.messages : en.messages;
        const t = (key: string) =>
          Object.hasOwn(messages, key)
            ? messages[key]
            : (en.messages[key] ?? en.messages.error);
        const Component = component;
        return <Component {...props} t={t} />;
      }),
    );
  register("plugins.bundle.config", { key: name }, (props) => (
    <Account t={props.t} />
  ));
  register("conversation.chat.turnTail", { id: name + "/stocks" }, Tail);
  for (const key of ["us_stock_analyze", "us_stock_status"]) {
    register("tool.call.toolview", { key }, ({ block, t }) => (
      <div style={{ ...row, padding: "8px 0" }}>
        <MarketIcon />
        <strong style={{ marginRight: "auto" }}>{t("product")}</strong>
        <span style={subtle}>
          {t(
            block.meta?.state === "pending"
              ? "submittedTool"
              : block.meta?.state || (block.isError ? "error" : "checking"),
          )}
        </span>
      </div>
    ));
  }
}
