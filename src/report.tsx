import { Dashboard } from "./board.tsx";
import { Live, liveData } from "./live.tsx";
import { useState, useEffect, useRef } from "react";
import { init, use } from "echarts/core";
import { LineChart, BarChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
import { accent, action, row, rule, hint } from "./inline.tsx";
use([
  GridComponent,
  TooltipComponent,
  LegendComponent,
  MarkLineComponent,
  LineChart,
  BarChart,
  SVGRenderer,
]);
const colors = [
  "#159985",
  "#547de2",
  "#d99434",
  "#a170d6",
  "#db6274",
  "#42aabe",
];
function Plot({ plot, onError }) {
  const ref = useRef(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let chart;
    const draw = () => {
      if (!el.clientWidth) return;
      try {
        if (chart) {
          chart.resize();
          return;
        }
        chart = init(el, null, { renderer: "svg" });
        const many = plot.series.length > 1;
        const bars = plot.series[0].type === "bar";
        const long = plot.xAxis.data?.some((v) => String(v).length > 12);
        const ink = getComputedStyle(el).color;
        const label = {
          color: ink,
          opacity: 0.72,
          fontSize: 11,
          hideOverlap: true,
        };
        chart.setOption({
          animation: false,
          color: colors,
          useUTC: true,
          grid: {
            top: many ? 52 : 18,
            left: 9,
            right: 16,
            bottom: 10,
            containLabel: true,
          },
          legend: {
            show: many,
            type: "scroll",
            left: 0,
            right: 0,
            top: 4,
            itemWidth: 12,
            itemHeight: 8,
            textStyle: { color: ink, fontSize: 11 },
            pageTextStyle: { color: ink },
          },
          tooltip: {
            trigger: "axis",
            confine: true,
            renderMode: "richText",
            textStyle: { fontSize: 12 },
            axisPointer: { type: bars ? "shadow" : "line" },
          },
          xAxis: {
            ...plot.xAxis,
            name: "",
            axisLabel: {
              ...label,
              rotate: long ? 32 : 0,
              width: long ? 116 : undefined,
              overflow: "truncate",
              formatter:
                plot.xAxis.type === "time"
                  ? "{MM}-{dd}"
                  : long
                    ? (v: string) =>
                        v.length > 17 ? v.slice(0, 9) + "…" + v.slice(-7) : v
                    : undefined,
            },
            axisTick: { show: false },
            axisLine: { lineStyle: { color: "#8898ad55" } },
            splitLine: { show: false },
          },
          yAxis: {
            ...plot.yAxis,
            name: "",
            axisLabel: { ...label, showMinLabel: false, showMaxLabel: false },
            splitLine: { lineStyle: { color: "#8898ad30", type: "dashed" } },
          },
          series: plot.series.map((s) => ({
            ...s,
            showSymbol: s.data.length <= 10,
            symbol: "circle",
            symbolSize: 6,
            barMaxWidth: 38,
            itemStyle:
              s.type === "bar"
                ? { ...s.itemStyle, borderRadius: [4, 4, 0, 0] }
                : s.itemStyle,
            labelLayout: { hideOverlap: true },
            label: { position: "top", color: ink, fontSize: 10 },
            emphasis: { focus: "series" },
          })),
        });
      } catch {
        onError();
      }
    };
    const observer = new ResizeObserver(draw);
    observer.observe(el);
    draw();
    return () => {
      observer.disconnect();
      chart?.dispose();
    };
  }, [plot]);
  return (
    <div
      role="img"
      aria-label={plot.title.text}
      ref={ref}
      style={{
        height: plot.series[0].type === "bar" ? 294 : 266,
        width: "100%",
      }}
    />
  );
}
function Figure({ image, t }) {
  const [failed, fail] = useState(false),
    [broken, hide] = useState(false);
  if (!image.plots?.length || failed)
    return broken || !image.src ? (
      <div style={hint}>{t("chart")}</div>
    ) : (
      <a href={image.src} target="_blank" rel="noreferrer">
        <img
          alt={image.alt}
          src={image.src}
          referrerPolicy="no-referrer"
          onError={() => hide(true)}
          style={{ width: "100%", display: "block" }}
        />
      </a>
    );
  return image.plots.map((plot, i) => (
    <div key={i}>
      <div
        style={{
          ...row,
          fontSize: 12,
          opacity: 0.78,
          gap: 6,
          margin: "12px 0 4px",
        }}
      >
        {[plot.yAxis.name, plot.xAxis.name].filter(Boolean).join(" · ")}
      </div>
      <Plot plot={plot} onError={() => fail(true)} />
    </div>
  ));
}
function Table({ grid, t, preview = false }) {
  const [head, ...rows] = grid;
  const model = head.findIndex((h) => /model|模型/i.test(h));
  const rank = head.findIndex((h) => /^(#|rank|排名|名次)$/i.test(h));
  const fields = head.map((_, i) => i).filter((j) => j !== model && j !== rank);
  return (
    <div style={{ marginTop: preview ? 9 : 22 }}>
      {!preview && (
        <div style={{ ...row, marginBottom: 10 }}>
          <strong>{t("details")}</strong>
          <span style={hint}>
            {rows.length} {t("rows")}
          </span>
        </div>
      )}
      <div
        tabIndex={0}
        style={{
          overflow: "auto",
          maxHeight: preview ? 320 : 400,
          border: rule,
          borderRadius: 12,
        }}
      >
        <table
          aria-label={t("details")}
          style={{
            borderSpacing: 0,
            borderCollapse: "separate",
            fontSize: 12,
            width: "100%",
            lineHeight: 1.5,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {model >= 0 && fields.length ? (
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td
                    style={{
                      padding: "12px 14px",
                      borderBottom: i === rows.length - 1 ? 0 : rule,
                      background: i % 2 ? "#8596ab09" : "transparent",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "baseline",
                        gap: 9,
                        fontSize: 13,
                        fontWeight: 600,
                      }}
                    >
                      {rank >= 0 && (
                        <span
                          style={{
                            color: accent,
                            minWidth: 18,
                            fontWeight: 700,
                          }}
                        >
                          {r[rank]}
                        </span>
                      )}
                      <span style={{ minWidth: 0, overflowWrap: "anywhere" }}>
                        {r[model]}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns:
                          "repeat(auto-fit,minmax(78px,1fr))",
                        gap: 8,
                        marginTop: 7,
                      }}
                    >
                      {fields.map((j) => (
                        <div key={j}>
                          <div style={{ ...hint, fontSize: 11 }}>{head[j]}</div>
                          <div style={{ fontWeight: 550, fontSize: 13 }}>
                            {r[j] || "—"}
                          </div>
                        </div>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          ) : (
            [head, ...rows].map((r, i) => {
              const Group = i ? "tbody" : "thead";
              return (
                <Group key={i}>
                  <tr>
                    {head.map((_, j) => {
                      const Cell = i && j ? "td" : "th";
                      return (
                        <Cell
                          key={j}
                          scope={!i ? "col" : !j ? "row" : undefined}
                          style={{
                            position: !i || !j ? "sticky" : "static",
                            top: i ? undefined : 0,
                            left: j ? undefined : 0,
                            zIndex: i ? 1 : j ? 2 : 3,
                            background: !i
                              ? "light-dark(#edf3f6,#26313e)"
                              : !j
                                ? "light-dark(#f8fafc,#202731)"
                                : "transparent",
                            padding: "10px clamp(5px,1vw,12px)",
                            textAlign: j ? "right" : "left",
                            fontWeight: !i || !j ? 600 : 400,
                            borderBottom: i === rows.length ? 0 : rule,
                            maxWidth: j ? 210 : 150,
                            minWidth: j ? 60 : 52,
                            whiteSpace:
                              (!i && !j && String(r[j]).length <= 10) ||
                              (i && j && String(r[j]).length <= 22)
                                ? "nowrap"
                                : "normal",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {r[j] || "—"}
                        </Cell>
                      );
                    })}
                  </tr>
                </Group>
              );
            })
          )}
        </table>
      </div>
    </div>
  );
}
function label(image, t) {
  const title = image.plots?.[0]?.title.text || image.alt || "";
  for (const [re, key] of [
    [/drawdown|回撤/i, "drawdowns"],
    [/turnover|成交额/i, "volumes"],
    [/share|份额|占比/i, "shares"],
    [/daily.*token|每日.*用量/i, "dailyUsage"],
    [/indexed|adjusted close|相对走势|归一化/i, "prices"],
  ] as const)
    if (re.test(title)) return t(key);
  return title || t("chartLabel");
}
export function Report({
  summary,
  preview,
  html,
  t,
  href,
  busy,
  offline,
  connecting,
}: any) {
  const [selected, select] = useState(0);
  const [bad, fail] = useState("");
  const board = html && html !== bad;
  if (busy && !board)
    return <Live {...{ t, preview, connecting, offline, Table }} />;
  const charts = summary?.charts || [];
  const index = charts[selected] ? selected : 0,
    image = charts[index];
  const labels = charts.map((c) => label(c, t));
  const grid = summary?.details?.length
    ? summary.details
    : preview?.ranking?.length && preview.grid?.length
      ? liveData(preview, t).rows
      : summary?.grid?.length
        ? summary.grid
        : preview?.grid || [];
  const title = image?.plots?.[0]?.title.text || image?.alt;

  return (
    <section
      style={{
        margin: "14px 0",
        fontSize: 14,
        lineHeight: 1.48,
        minWidth: 0,
        overflowWrap: "anywhere",
      }}
    >
      {board ? (
        <Dashboard html={html} t={t} busy={busy} onFail={() => fail(html)} />
      ) : (
        image && (
          <div
            style={{
              border: rule,
              borderRadius: 16,
              padding: "15px 16px 6px",
              background:
                "linear-gradient(155deg,#1599850d,transparent 42%),light-dark(#fff,#191e27)",
            }}
          >
            {charts.length > 1 && (
              <div style={{ ...row, gap: 4, marginBottom: 14 }}>
                {charts.map((c, i) => (
                  <button
                    key={i}
                    type="button"
                    data-mode={i}
                    aria-pressed={i === index}
                    title={c.plots?.[0]?.title.text || c.alt}
                    style={{
                      ...action,
                      fontSize: 12,
                      fontWeight: 600,
                      borderRadius: 8,
                      padding: "6px 10px",
                      maxWidth: "100%",
                      whiteSpace: "nowrap",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      color: i === index ? "white" : "inherit",
                      background: i === index ? "#117769" : "#8698ad15",
                    }}
                    onClick={() => select(i)}
                  >
                    {labels[i]}
                    {labels.filter((v) => v === labels[i]).length > 1
                      ? " · " + (i + 1)
                      : ""}
                  </button>
                ))}
              </div>
            )}
            {title && (
              <div
                style={{
                  fontSize: 16,
                  fontWeight: 620,
                  lineHeight: 1.4,
                  letterSpacing: "-.02em",
                  marginBottom: 8,
                }}
              >
                {title}
              </div>
            )}
            <Figure key={index + ":" + image.src} image={image} t={t} />
          </div>
        )
      )}
      {!board && grid.length > 1 && <Table grid={grid} t={t} />}
      {!board && !image && !grid.length && summary?.lead && (
        <div>{summary.lead}</div>
      )}
      {busy ? (
        <div role="status" style={{ ...hint, marginTop: 9 }}>
          {t(offline ? "reconnecting" : "updatingBoard")}
        </div>
      ) : (
        href && (
          <div style={{ ...row, marginTop: 12, justifyContent: "flex-end" }}>
            <a
              data-continue=""
              href={href}
              target="_blank"
              rel="noreferrer"
              style={{
                ...action,
                display: "inline-flex",
                gap: 9,
                color: accent,
                fontWeight: 600,
              }}
            >
              {t("continueReport")} ↗
            </a>
          </div>
        )
      )}
    </section>
  );
}
