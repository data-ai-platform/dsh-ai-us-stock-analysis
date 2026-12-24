import { useEffect, useRef, useState } from "react";
import { init, use } from "echarts/core";
import { BarChart } from "echarts/charts";
import { GridComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
use([BarChart, GridComponent, TooltipComponent, SVGRenderer]);

export function Plot({ series, timeline, accent, onError }) {
  const ref = useRef<HTMLDivElement>(null);
  const [metric, setMetric] = useState(0);
  const current = series[metric] || series[0];
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let chart, observer;
    try {
      chart = init(el, null, { renderer: "svg" });
      const points = current.points;
      const ink = "currentColor";
      const category = {
        type: "category",
        data: points.map((p) => p.name),
        inverse: !timeline,
        axisTick: { show: false },
        axisLine: { show: false },
        axisLabel: {
          color: ink,
          fontSize: 11,
          interval: 0,
          hideOverlap: true,
          width: timeline ? 70 : 84,
          overflow: "truncate",
          rotate: timeline && points.length > 4 ? 35 : 0,
        },
      };
      const value = {
        type: "value",
        splitNumber: 3,
        show: true,
        axisLabel: {
          formatter: "{value}%",
          color: ink,
          opacity: 0.65,
          fontSize: 10,
          hideOverlap: true,
        },
        splitLine: { lineStyle: { color: "#8796af33", type: "dashed" } },
      };
      chart.setOption({
        animation: false,
        grid: {
          top: timeline ? 26 : 8,
          left: 12,
          right: 18,
          bottom: 10,
          containLabel: true,
        },
        tooltip: {
          trigger: "axis",
          confine: true,
          renderMode: "richText",
          axisPointer: { type: "shadow" },
          formatter: (items) => {
            const p = points[items[0]?.dataIndex];
            return p ? p.name + "   " + p.raw : "";
          },
        },
        xAxis: timeline ? category : value,
        yAxis: timeline ? value : category,
        series: [
          {
            type: "bar",
            barMaxWidth: timeline ? 32 : 16,
            data: points.map((p) => ({
              value: p.value,
              itemStyle: {
                borderRadius: 4,
                color:
                  current.kind === "ret"
                    ? p.value < 0
                      ? "#df7164"
                      : "#15a287"
                    : accent,
              },
            })),
            label: {
              show: timeline,
              position: "top",
              color: ink,
              fontSize: 11,
              formatter: (p) => points[p.dataIndex].raw,
            },
            labelLayout: { hideOverlap: true },
          },
        ],
      });
      observer = new ResizeObserver(() => {
        if (el.clientWidth > 0) chart.resize();
      });
      observer.observe(el);
    } catch {
      onError(true);
    }
    return () => {
      observer?.disconnect();
      chart?.dispose();
    };
  }, [current, timeline, accent, onError]);
  return (
    <div>
      <div
        style={{
          display: "flex",
          gap: 6,
          flexWrap: "wrap",
          padding: "10px 0 2px",
        }}
      >
        {series.map((s, i) => (
          <button
            key={i}
            type="button"
            aria-pressed={metric === i}
            onClick={() => setMetric(i)}
            style={{
              font: "inherit",
              fontSize: 12,
              cursor: "pointer",
              border: 0,
              borderBottom:
                "2px solid " + (metric === i ? "currentColor" : "transparent"),
              fontWeight: metric === i ? 650 : 400,
              opacity: metric === i ? 1 : 0.72,
              color: "inherit",
              padding: "4px 6px",
              background: "transparent",
            }}
          >
            {s.label}
          </button>
        ))}
      </div>
      <div
        role="img"
        aria-label={
          current.label +
          " · " +
          current.points.map((p) => p.name + " " + p.raw).join(", ")
        }
        ref={ref}
        style={{
          width: "100%",
          height: timeline
            ? 210
            : Math.max(136, 36 * current.points.length + 38),
        }}
      />
    </div>
  );
}
