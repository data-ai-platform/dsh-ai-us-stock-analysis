import { clusters } from "./clusters.ts";
import { useEffect, useState } from "react";
import { eventsText, topicText } from "./event-labels.ts";
import { hint, row, action } from "./inline.tsx";

import { words } from "./labels.ts";
const color = ["light-dark(#315eb1,#94bcff)", "light-dark(#975410,#f6bb68)"];
export function Track({
  bars,
  instance,
  events,
  day,
  focus,
  t,
  tracking,
  filter,
  setFilter,
  selecting,
}) {
  const [layout, set] = useState({ width: 0, x: [] as number[] });
  const topics = topicText(t.lang);
  const w = words(t.lang),
    txt = eventsText(t.lang);
  const dates = bars.map((b) =>
    new Date(b.timestamp).toISOString().slice(0, 10),
  );
  const entries = events.filter((e) => !filter || e.type === filter - 1);
  const days = [...new Set<string>(entries.map((e) => e.date))].sort();
  const key = dates.join();
  useEffect(() => {
    let frame = 0,
      closed = false,
      prev = "",
      chart;
    function sync() {
      if (closed) return;
      chart = instance.current;
      if (!chart) return;
      const width = chart.getSize("candle_pane", "main")?.width || 0;
      const x = chart
        .convertToPixel(
          dates.map((_, dataIndex) => ({ dataIndex })),
          { paneId: "candle_pane" },
        )
        .map((p) => p.x);
      const next = width + ":" + x.join();
      if (next !== prev) {
        prev = next;
        set({ width, x });
      }
    }
    function queue() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(sync);
    }
    frame = requestAnimationFrame(() => {
      chart = instance.current;
      if (!chart || closed) return;
      for (const n of ["onScroll", "onZoom", "onVisibleRangeChange"])
        chart.subscribeAction(n, queue);
      window.addEventListener("resize", queue);
      sync();
    });
    return () => {
      closed = true;
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", queue);
      for (const n of ["onScroll", "onZoom", "onVisibleRangeChange"])
        chart?.unsubscribeAction(n, queue);
    };
  }, [key, tracking]);
  const active = dates.indexOf(day),
    px = layout.x[active];
  useEffect(() => {
    if (
      active >= 0 &&
      instance.current &&
      layout.width &&
      Number.isFinite(px) &&
      (px < 0 || px > layout.width)
    )
      instance.current.scrollToDataIndex(active);
  }, [day, layout.width]);
  const at = (d: string) => layout.x[dates.indexOf(d)];
  const onScreen = (x: number) =>
    Number.isFinite(x) && x >= 0 && x <= layout.width;
  function step(n: number) {
    if (days.length)
      focus(
        n > 0
          ? days.find((d) => d > day) || days[0]
          : days
              .slice()
              .reverse()
              .find((d) => d < day) || days.at(-1),
      );
  }
  const [expanded, expand] = useState("");
  useEffect(() => expand(""), [filter, key]);
  if (!events.length || selecting) return null;
  const groups = clusters(
    entries.filter((e) => onScreen(at(e.date))),
    at,
  );
  const centers = groups.map((g) =>
    Math.min(
      layout.width - 23,
      Math.max(23, (at(g[0].date) + at(g.at(-1).date)) / 2),
    ),
  );
  const label = (e) =>
    e.type
      ? txt[1] + " · " + e.date.slice(5)
      : e.delta.toLocaleString(t.lang, {
          style: "percent",
          maximumFractionDigits: 2,
          signDisplay: "exceptZero",
        });
  function choose(e) {
    if (!filter && events.some((o) => o.date === e.date && o.type !== e.type))
      setFilter(e.type + 1);
    focus(e.date);
  }
  return (
    <div
      data-track=""
      tabIndex={0}
      onKeyDown={(e) => {
        if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
          e.preventDefault();
          step(e.key === "ArrowRight" ? 1 : -1);
        }
      }}
      style={{ position: "relative", outlineOffset: 3 }}
    >
      {onScreen(px) && (
        <div
          style={{
            position: "absolute",
            left: px,
            top: -tracking,
            height: tracking + 10,
            pointerEvents: "none",
            borderLeft: "1px dashed #6088bc99",
            zIndex: 2,
          }}
        />
      )}
      <div
        style={{
          height: 32,
          position: "relative",
          background:
            "linear-gradient(transparent 49%,#8792aa33 49% 52%,transparent 52%)",
        }}
      >
        {groups.map((group, j) => {
          const first = group[0],
            multi = group.length > 1,
            selected = group.some((e) => e.date === day);
          const center = centers[j];
          const width = Math.max(
            0,
            Math.min(
              layout.width,
              2 *
                Math.min(
                  center,
                  layout.width - center,
                  (center - (centers[j - 1] ?? -Infinity)) / 2,
                  ((centers[j + 1] ?? Infinity) - center) / 2,
                ) -
                3,
            ),
          );
          const title = group
            .map((e) => e.date + " · " + txt[e.type] + " " + label(e))
            .join("\n");
          const mixed = group.some((e) => e.type !== first.type);
          const id = group.map((e) => e.date + ":" + e.type).join(",");
          const tint = mixed
            ? "light-dark(#5542ab,#bfb5ff)"
            : color[first.type];
          return (
            <button
              key={id}
              data-track-day={multi ? undefined : first.date}
              data-cluster={multi ? group.length : undefined}
              aria-expanded={multi ? expanded === id : undefined}
              aria-pressed={selected}
              title={title}
              aria-label={title}
              type="button"
              onClick={() =>
                multi ? expand(expanded === id ? "" : id) : choose(first)
              }
              style={{
                position: "absolute",
                left: center,
                transform: "translateX(-50%)",
                top: 3,
                padding: "0 5px",
                border: 0,
                borderRadius: 8,
                height: 26,
                background:
                  "color-mix(in srgb, " +
                  tint +
                  (selected ? " 22%" : " 10%") +
                  ", Canvas)",
                cursor: "pointer",
                color: tint,
                fontSize: 11,
                fontWeight: 650,
                whiteSpace: "nowrap",
                minWidth: 22,
                maxWidth: Math.max(26, width),
                overflow: "hidden",
                textOverflow: "ellipsis",
                boxShadow: selected ? "inset 0 0 0 1px currentColor" : "none",
              }}
            >
              {multi ? (
                <>
                  {width >= 120
                    ? (mixed ? txt[0] + " / " + txt[1] : txt[first.type]) + " "
                    : ""}
                  {group.length} {expanded === id ? "▴" : "▾"}
                </>
              ) : width >= (first.type ? 112 : 75) ? (
                label(first)
              ) : (
                "●"
              )}
            </button>
          );
        })}
      </div>
      {groups
        .filter(
          (g) =>
            g.length > 1 &&
            g.map((e) => e.date + ":" + e.type).join(",") === expanded,
        )
        .map((group) => (
          <div
            key={expanded}
            data-cluster-items=""
            style={{ ...row, flexWrap: "wrap", gap: 5, padding: "6px 0" }}
          >
            {group.map((e) => (
              <button
                type="button"
                data-track-day={e.date}
                key={e.date + ":" + e.type}
                aria-pressed={e.date === day}
                onClick={() => choose(e)}
                style={{
                  ...action,
                  fontSize: 12,
                  borderRadius: 7,
                  padding: "6px 9px",
                  background: e.date === day ? "#6597d230" : "#8596ac12",
                  color: color[e.type],
                }}
              >
                {e.date.slice(5)} · {e.type ? txt[1] : label(e)}
              </button>
            ))}
          </div>
        ))}
      <div
        style={{
          ...row,
          justifyContent: "space-between",
          minHeight: 32,
          gap: 4,
        }}
      >
        <div
          style={{
            ...row,
            gap: 3,
            background: "#8596ac12",
            borderRadius: 9,
            padding: 3,
          }}
        >
          {[w.all, txt[0], txt[1]].map((s, j) => (
            <button
              key={s}
              type="button"
              data-track-filter={j}
              aria-pressed={filter === j}
              style={{
                ...action,
                fontSize: 12,
                padding: "4px 9px",
                borderRadius: 7,
                fontWeight: filter === j ? 650 : 450,
                background: filter === j ? "#6597d21c" : "transparent",
                color: j ? color[j - 1] : "inherit",
              }}
              onClick={() => {
                setFilter(j);
                const available = events.filter((e) => !j || e.type === j - 1);
                if (!available.some((e) => e.date === day))
                  focus(available[0]?.date || "");
              }}
            >
              {s}
            </button>
          ))}
        </div>
        <div style={{ ...row, gap: 5 }}>
          <small style={hint}>
            {!days.length && filter === 2 ? topics[0] : day}
          </small>
          {days.length > 0 &&
            [-1, 1].map((n) => (
              <button
                key={n}
                type="button"
                style={{
                  ...action,
                  padding: "3px 9px",
                  background: "#8792aa15",
                }}
                disabled={!days.length}
                onClick={() => step(n)}
              >
                {n < 0 ? "←" : "→"}
              </button>
            ))}
        </div>
      </div>
    </div>
  );
}
