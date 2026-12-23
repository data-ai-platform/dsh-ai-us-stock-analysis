import { useLayoutEffect, useEffect, useRef, useState, useMemo } from "react";
declare const __LOCAL_ECHARTS__: string;
const library = typeof __LOCAL_ECHARTS__ === "string" ? __LOCAL_ECHARTS__ : "";
import { row, rule, action, accent } from "./inline.tsx";

// Generated reports run in an opaque sandbox. No host API, external CDN or navigation bridge.
export function frameSource(html: string) {
  if (
    !html ||
    html.length > 700000 ||
    /<(?:base|object|embed|iframe|frame|form|applet|portal|webview)\b|<meta[^>]*http-equiv|\b(?:location\s*(?:[.\[]|=)|window\.open\s*\(|document\.write\s*\()|<a\s[^>]*href\s*=/i.test(
      html,
    )
  )
    return "";
  const policy =
    "default-src 'none'; base-uri 'none'; form-action 'none'; connect-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; frame-src 'none'; worker-src 'none'";
  const local = html
    .replace(/<script\b[^>]*\bsrc\s*=[^>]*>[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<link\b[^>]*>/gi, "")
    .replace(/<!doctype[^>]*>/i, "");
  const boot = `<script>
 (()=>{let failed=false;
 document.addEventListener('keydown',e=>{if(e.key==='Escape')parent.postMessage('dsh-report-exit','*')});
 window.addEventListener('error',()=>{failed=true});
 document.addEventListener('click',e=>{if(e.target.closest?.('a'))e.preventDefault()},true);
 window.addEventListener('load',()=>setTimeout(()=>{
 const ok=!failed && (document.body.innerText.trim().length || document.querySelector('canvas,svg'));
 parent.postMessage(ok?'dsh-report-ready':'dsh-report-error','*')
 },250));})();
 </script>`;
  return (
    '<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="' +
    policy +
    '"><meta name="referrer" content="no-referrer">' +
    boot +
    "<script>" +
    library.replace(/<\/script/gi, "<\\/script") +
    "</script>" +
    local
  );
}
export function Dashboard({ html, t, busy, onFail }) {
  const ref = useRef<HTMLIFrameElement>(null),
    box = useRef<HTMLDialogElement>(null),
    trigger = useRef<HTMLButtonElement>(null);
  const [placeholder, measure] = useState(0);
  const [top, inset] = useState(72);
  const scroll = useRef<{ element: HTMLElement; top: number } | null>(null);
  function enlarge() {
    const node = box.current;
    if (!node || !node.showModal) return;
    for (let el = node.parentElement; el; el = el.parentElement) {
      if (
        el.scrollHeight > el.clientHeight &&
        /auto|scroll/.test(getComputedStyle(el).overflowY)
      ) {
        scroll.current = { element: el, top: el.scrollTop };
        break;
      }
    }
    measure(node.getBoundingClientRect().height);
    // Electron delegates title-bar hit testing to the OS, even over z-index overlays.
    const dragBottom = Math.max(
      0,
      ...Array.from(
        document.querySelectorAll('[data-window-drag="true"]'),
        (el) => el.getBoundingClientRect(),
      )
        .filter((r) => r.top < 80 && r.bottom < 150)
        .map((r) => r.bottom),
    );
    inset(Math.max(68, Math.ceil(dragBottom) + 8));
    expand(true);
  }
  const [large, expand] = useState(false),
    [ready, mark] = useState(false);
  const [zoom, scale] = useState(1);
  useEffect(() => {
    const node = box.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.contentRect.width;
      scale(!large && width >= 500 && width < 860 ? 0.82 : 1);
    });
    observer.observe(node);
    return () => observer.disconnect();
  }, [large]);
  const src = useMemo(() => frameSource(html), [html]);
  useEffect(() => {
    mark(false);
    if (!src) {
      onFail();
      return;
    }
    const timer = setTimeout(() => onFail(), 10000);
    const receive = (e: MessageEvent) => {
      if (
        !ref.current ||
        e.source !== ref.current.contentWindow ||
        e.origin !== "null"
      )
        return;
      if (e.data === "dsh-report-exit") expand(false);
      if (e.data === "dsh-report-ready") {
        clearTimeout(timer);
        mark(true);
      }
      if (e.data === "dsh-report-error") {
        clearTimeout(timer);
        onFail();
      }
    };
    window.addEventListener("message", receive);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("message", receive);
    };
  }, [src]);
  // Promote the existing frame to the browser top layer. Moving or recreating
  // the iframe would discard scroll position, filters and chart state.
  useLayoutEffect(() => {
    const node = box.current;
    if (!node) return;
    if (large) {
      node.removeAttribute("open");
      try {
        node.showModal();
      } catch {
        node.open = true;
        expand(false);
        return;
      }
      trigger.current?.focus({ preventScroll: true });
    } else if (node.matches(":modal")) {
      const saved = scroll.current;
      scroll.current = null;
      node.close();
      node.open = true;
      trigger.current?.focus({ preventScroll: true });
      if (saved) {
        const restore = () => {
          if (
            saved.element.contains(node) &&
            !node.matches(":modal") &&
            saved.element.scrollTop !== saved.top
          )
            saved.element.scrollTop = saved.top;
        };
        restore();
        const frame = requestAnimationFrame(restore);
        return () => cancelAnimationFrame(frame);
      }
    }
  }, [large]);
  return (
    <div style={{ height: large ? placeholder : undefined }}>
      <style>{`dialog[data-dashboard]::backdrop{background:rgba(10,20,36,.56);backdrop-filter:blur(3px)}
 [data-dashboard] button[data-enlarge]:focus-visible{outline:2px solid #199988;outline-offset:2px}
 [data-dashboard] button[data-enlarge]:hover{filter:brightness(.91)}`}</style>
      <dialog
        ref={box}
        open
        aria-label={t("board")}
        role={large ? "dialog" : "group"}
        onCancel={(e) => {
          e.preventDefault();
          expand(false);
        }}
        onMouseDown={(e) => {
          if (large && e.target === e.currentTarget) e.preventDefault();
        }}
        onClick={(e) => {
          if (!large || e.target !== e.currentTarget) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (
            e.clientX < r.left ||
            e.clientX > r.right ||
            e.clientY < r.top ||
            e.clientY > r.bottom
          )
            expand(false);
        }}
        data-dashboard={ready ? "ready" : "loading"}
        style={{
          margin: 0,
          padding: 0,
          boxSizing: "border-box",
          width: "100%",
          height: "auto",
          maxHeight: "none",
          maxWidth: "none",
          color: "inherit",
          font: "inherit",
          position: "static",
          WebkitAppRegion: "no-drag",
          border: rule,
          borderRadius: 14,
          overflow: "hidden",
          background: "light-dark(#fff,#18212b)",
          ...(large
            ? {
                position: "fixed",
                inset: top + "px 2vw 2vh",
                width: "96vw",
                height: "calc(98dvh - " + top + "px)",
                boxShadow: "0 16px 58px #07152538",
                display: "flex",
                flexDirection: "column",
              }
            : {}),
        }}
      >
        <div
          style={{
            ...row,
            WebkitAppRegion: "no-drag",
            flex: "0 0 auto",
            position: "relative",
            zIndex: 1,
            flexWrap: "nowrap",
            padding: "8px 12px",
            gap: 8,
            borderBottom: rule,
          }}
        >
          <span
            aria-hidden="true"
            style={{ color: accent, display: "inline-flex" }}
          >
            <svg
              width="17"
              height="17"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
            >
              <rect x="2" y="2" width="16" height="16" rx="3" />
              <path d="M6 14V9m4 5V5m4 9v-3" />
            </svg>
          </span>
          <strong style={{ fontSize: 13 }}>
            {t(!ready ? "loadingBoard" : busy ? "draftBoard" : "board")}
          </strong>
          <button
            type="button"
            ref={trigger}
            data-enlarge=""
            aria-pressed={large}
            style={{
              ...action,
              marginLeft: "auto",
              WebkitAppRegion: "no-drag",
              pointerEvents: "auto",
              display: "inline-flex",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              flexShrink: 0,
              whiteSpace: "nowrap",
              minHeight: large ? 40 : 34,
              padding: "6px 14px",
              borderRadius: 9,
              background: large ? "#0a7169" : "#15998514",
              color: large ? "#fff" : accent,
              fontWeight: 600,
            }}
            onClick={(e) => {
              e.stopPropagation();
              if (large) expand(false);
              else enlarge();
            }}
          >
            {t(large ? "restoreBoard" : "enlargeBoard")}
            <svg
              aria-hidden="true"
              width="16"
              height="16"
              viewBox="0 0 20 20"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path
                d={
                  large
                    ? "M5 5l10 10M15 5L5 15"
                    : "M12 3h5v5m0-5-6 6M8 17H3v-5m0 5 6-6"
                }
              />
            </svg>
          </button>
        </div>
        {src && (
          <iframe
            ref={ref}
            sandbox="allow-scripts"
            referrerPolicy="no-referrer"
            title={t("board")}
            style={{
              display: "block",
              width: "100%",
              zoom,
              border: 0,
              background: "#fff",
              colorScheme: "light",
              height: large
                ? "100%"
                : "clamp(" +
                  360 / zoom +
                  "px," +
                  55 / zoom +
                  "vh," +
                  540 / zoom +
                  "px)",
              minHeight: 0,
            }}
            srcDoc={src}
          />
        )}
      </dialog>
    </div>
  );
}
