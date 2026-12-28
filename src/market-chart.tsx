import { useEffect, useRef } from "react";
import { init, use } from "echarts/core";
import { LineChart, BarChart, HeatmapChart } from "echarts/charts";
import {
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
} from "echarts/components";
import { SVGRenderer } from "echarts/renderers";
use([
  LineChart,
  BarChart,
  HeatmapChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  DataZoomComponent,
  VisualMapComponent,
  SVGRenderer,
]);

export const colors = [
  "#008f82",
  "#5676dd",
  "#ec913a",
  "#df628a",
  "#1596d0",
  "#9472c2",
  "#98a935",
  "#b37251",
  "#5f9eb0",
  "#ae64a6",
];
export function transform(close: number[], mode: string) {
  let peak = close[0];
  return close.map((v) => {
    peak = Math.max(v, peak);
    return Number(
      (mode === "drawdown"
        ? 100 * (v / peak - 1)
        : (100 * v) / close[0]
      ).toFixed(3),
    );
  });
}
export function MarketChart({
  mode,
  preview,
  t,
  onError,
  focus,
  tiles,
  expanded,
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { market, matrix } = preview;
  const instance = useRef<any>(null);
  const locale = useRef(t.lang);
  locale.current = t.lang;
  const heat = mode === "heat";
  const height = heat
    ? Math.min(450, Math.max(224, 48 * matrix.names.length + 56))
    : expanded
      ? 285
      : tiles
        ? 202
        : 234;
  const label = t(mode);
  useEffect(() => {
    instance.current?.resize();
  }, [t.lang]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let chart, observer;
    try {
      chart = init(el, null, { renderer: "svg" });
      const axisLabel = {
        color: "currentColor",
        fontSize: 11,
        hideOverlap: true,
      };
      const axis = {
        type: "category",
        axisLabel,
        axisTick: { show: false },
        axisLine: { show: false },
      };
      const option: any = {
        animation: false,
        color: colors,
        tooltip: {
          renderMode: "richText",
          confine: true,
          trigger: heat ? "item" : "axis",
        },
        grid: { top: 15, bottom: 24, left: 12, right: 12, containLabel: true },
      };
      if (heat) {
        const names = matrix.names;
        option.xAxis = {
          ...axis,
          data: names,
          axisLabel: {
            ...axisLabel,
            rotate: names.length > 4 || el.clientWidth < 450 ? 40 : 0,
            interval: 0,
          },
        };
        option.yAxis = { ...axis, data: names, inverse: true };
        option.visualMap = {
          show: false,
          min: -1,
          max: 1,
          inRange: { color: ["#f08d80", "#f1f3f7", "#38c3b3"] },
        };
        option.tooltip.formatter = ({ value: [x, y, n] }) =>
          names[x] +
          " × " +
          names[y] +
          "   " +
          n.toLocaleString(locale.current || "en", {
            minimumFractionDigits: 3,
            maximumFractionDigits: 3,
          });
        option.series = [
          {
            type: "heatmap",
            data: matrix.data.flatMap((row, y) => row.map((v, x) => [x, y, v])),
            itemStyle: {
              borderWidth: 2,
              borderColor: "#ffffff66",
              borderRadius: 5,
            },
            label: {
              show: el.clientWidth / names.length > 45,
              color: "#162d37",
              formatter: (p) =>
                p.value[2].toLocaleString(locale.current || "en", {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                }),
            },
          },
        ];
      } else {
        const bars = mode === "turnover",
          dd = mode === "drawdown";
        const format = (n: number) =>
          n.toLocaleString(locale.current || "en-US", {
            maximumFractionDigits: 2,
          }) + (bars ? "" : "%");
        option.tooltip.valueFormatter = format;
        option.grid = {
          ...option.grid,
          top: tiles ? 14 : 44,
          bottom: expanded ? 45 : 10,
        };
        option.legend = {
          show: !tiles,
          type: "scroll",
          left: 6,
          right: 6,
          top: 4,
          textStyle: { color: "currentColor" },
          pageTextStyle: { color: "currentColor" },
          itemWidth: 14,
          itemHeight: 8,
        };
        option.xAxis = {
          ...axis,
          data: market.dates,
          boundaryGap: bars,
          axisLabel: { ...axisLabel, formatter: (v) => v.slice(5) },
        };
        option.yAxis = {
          type: "value",
          scale: !bars,
          splitNumber: 4,
          axisLabel: {
            ...axisLabel,
            formatter: (v) =>
              bars
                ? Intl.NumberFormat(locale.current || "en", {
                    notation: "compact",
                  }).format(v)
                : format(v),
          },
          splitLine: { lineStyle: { color: "#8594a632", type: "dashed" } },
        };
        if (expanded)
          option.dataZoom = [
            {
              type: "slider",
              bottom: 4,
              height: 15,
              brushSelect: false,
              showDetail: false,
              borderColor: "#899ab330",
              fillerColor: "#7995cb26",
              moveHandleSize: 0,
              minValueSpan: 1,
            },
          ];
        option.series = market.lines.map((l) => ({
          type: bars ? "bar" : "line",
          name: l.name,
          showSymbol: false,
          smooth: false,
          barMaxWidth: 18,
          itemStyle: { borderRadius: bars ? [3, 3, 0, 0] : 0 },
          lineStyle: { width: 2.3 },
          emphasis: { focus: "series" },
          areaStyle: dd ? { opacity: 0.08 } : undefined,
          data: bars
            ? l.volume
            : dd
              ? transform(l.close, mode)
              : l.close.map((v) => 100 * (v / l.close[0] - 1)),
        }));
      }
      chart.setOption(option);
      instance.current = chart;
      observer = new ResizeObserver(() => {
        if (el.clientWidth > 0) chart.resize();
      });
      observer.observe(el);
    } catch {
      onError(true);
    }
    return () => {
      instance.current = null;
      observer?.disconnect();
      chart?.dispose();
    };
  }, [mode, market, matrix, onError, heat, tiles, expanded]);
  useEffect(() => {
    const chart = instance.current;
    if (!chart || heat || !tiles) return;
    chart.setOption({
      series: market.lines.map((l) => {
        const active = !focus || l.name === focus;
        return {
          name: l.name,
          lineStyle: {
            opacity: active ? 1 : 0.17,
            width: focus === l.name ? 3 : 2.3,
          },
          itemStyle: { opacity: active ? 1 : 0.17 },
          ...(mode === "drawdown"
            ? { areaStyle: { opacity: active ? 0.09 : 0.01 } }
            : {}),
          z: active ? 4 : 2,
        };
      }),
    });
  }, [focus, market, mode, heat, tiles, expanded]);
  return (
    <div
      role="img"
      aria-label={label}
      style={{ height, width: "100%" }}
      ref={ref}
    />
  );
}
