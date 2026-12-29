import { words } from "./labels.ts";
import { Explorer } from "./explorer.tsx";
import { topicIndex } from "./chronology.ts";
import { Track } from "./track.tsx";
import { evidence } from "./signals.ts";
import { LanguageMenu, localDate } from "./display.tsx";
import { replyLanguage } from "./language.ts";
import { windows, identity, comparative } from "./finance.ts";
import { useEffect, useState, useRef } from "react";
import { init, dispose, registerOverlay } from "klinecharts";
import { aggregate, type Bar } from "./quotes.ts";
import { MarketChart } from "./market-chart.tsx";
import { row, action, hint, accent, rule } from "./inline.tsx";

function formats(t) {
  const fmt = (x: number) =>
    x.toLocaleString(t.lang || "en-US", {
      maximumFractionDigits: x < 1 ? 8 : 4,
      minimumFractionDigits: 2,
    });
  const date = (ms: number) => localDate(t, ms);
  const pct = (x: number) =>
    (x > 0 ? "+" : "") +
    x.toLocaleString(t.lang, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }) +
    "%";
  return { fmt, date, pct };
}
const control = {
  ...action,
  padding: "5px 8px",
  borderRadius: 6,
  fontSize: 12,
};
function Buttons({ options, value, select }) {
  return (
    <div
      style={{
        ...row,
        gap: 2,
        background: "#8194aa12",
        padding: 3,
        borderRadius: 9,
      }}
    >
      {options.map(([id, title]) => (
        <button
          type="button"
          style={{
            ...control,
            ...(id === value
              ? { background: "#1297861c", color: accent, fontWeight: 650 }
              : {}),
          }}
          key={id}
          aria-pressed={id === value}
          onClick={() => select(id)}
        >
          {title}
        </button>
      ))}
    </div>
  );
}
function Select({ label, items, value, set }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => set(e.target.value)}
      style={{
        ...control,
        border: rule,
        background: "light-dark(#f7f9fc,#222936)",
        borderColor: "#8093aa22",
      }}
    >
      {items.map(([id, text]) => (
        <option key={id} value={id}>
          {text}
        </option>
      ))}
    </select>
  );
}
function Canvas({
  day,
  filter,
  setFilter,
  selecting,
  onSpan,
  news,
  focus,
  levels,
  bars,
  main,
  sub,
  red,
  large,
  zh,
  t,
}) {
  const instance = useRef(null);
  const startX = useRef<number | null>(null);
  const [pixels, paint] = useState<number[]>();
  useEffect(() => {
    paint(undefined);
    startX.current = null;
  }, [selecting, bars.length]);
  function drag(e, done = false) {
    const x0 = startX.current;
    if (x0 == null || !instance.current) return;
    const x = e.clientX - e.currentTarget.getBoundingClientRect().left;
    const bounds = [Math.min(x0, x), Math.max(x0, x)];
    paint(bounds);
    if (done) {
      startX.current = null;
      const pair = instance.current
        .convertFromPixel(
          bounds.map((x) => ({ x })),
          {},
        )
        .map((p) => Math.max(0, Math.min(bars.length - 1, p.dataIndex)));
      if (pair.every(Number.isInteger)) onSpan(pair);
    }
  }

  const { fmt, date } = formats(t);
  const ref = useRef<HTMLDivElement>(null);
  const [cursor, move] = useState<Bar>();
  const [error, fail] = useState(false);
  // Polling delivers new object identities even while the series is unchanged.
  const key = JSON.stringify([bars, levels, news, filter]);
  const downX = useRef<number | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let observer: ResizeObserver | undefined;
    try {
      const chart = init(el, { decimalFoldThreshold: 12 });
      if (!chart) throw Error();
      fail(false);
      move(undefined);
      const up = red ? "#e35360" : "#099982",
        down = red ? "#099982" : "#e35360";
      const colors = {
        upColor: up,
        downColor: down,
        upBorderColor: up,
        downBorderColor: down,
        upWickColor: up,
        downWickColor: down,
      };
      chart.setTimezone("UTC");
      instance.current = chart;
      chart.setLocale(zh ? "zh-CN" : "en-US");
      chart.setPriceVolumePrecision(
        Math.min(
          10,
          Math.max(2, 3 - Math.floor(Math.log10(bars.at(-1).close))),
        ),
        2,
      );
      chart.setStyles({
        grid: {
          horizontal: { color: "#8492a425", style: "solid" },
          vertical: { show: false },
        },
        candle: {
          bar: colors,
          tooltip: { showRule: "none" },
          priceMark: { last: colors },
        },
        indicator: { bars: [colors], tooltip: { showRule: "follow_cross" } },
      });
      chart.setOffsetRightDistance(12);
      if (sub !== "off")
        chart.createIndicator(sub, false, { height: large ? 145 : 96 });
      if (main !== "off")
        chart.createIndicator(
          main === "MA" ? { name: "MA", calcParams: [5, 20, 60] } : main,
          false,
          { id: "candle_pane" },
        );
      chart.applyNewData(bars);
      if (news?.length) {
        for (const type of [0, 1]) {
          const name = "quoteSignal" + type;
          registerOverlay({
            name,
            totalStep: 2,
            createPointFigures: ({ coordinates: [{ x, y }] }) => [
              {
                type: "circle",
                attrs: { x, y: y + (type ? -9 : 9), r: 3.6 },
                styles: { color: type ? "#b97a1a" : "#446dc6" },
              },
            ],
          });
          for (const m of news.filter(
            (m) => m.type === type && (!filter || filter === type + 1),
          )) {
            const bar = bars.find((b) => b.timestamp === Date.parse(m.date));
            if (bar)
              chart.createOverlay({
                name,
                lock: true,
                points: [
                  {
                    timestamp: bar.timestamp,
                    value: type ? bar.high : bar.low,
                  },
                ],
                onClick: () => {
                  focus(m.date);
                  return true;
                },
              });
          }
        }
      }
      for (const l of levels)
        chart.createOverlay({
          name: "horizontalStraightLine",
          lock: true,
          points: [{ value: l.price }],
          styles: {
            line: {
              color: l.side === "support" ? "#17857b" : "#cd7a22",
              size: 1,
              style: "dashed",
              dashedValue: [5, 4],
            },
          },
        });
      chart.subscribeAction("onCrosshairChange", (e) =>
        move(bars[e.dataIndex]),
      );
      const resize = () => {
        if (el.clientWidth) {
          chart.resize();
          chart.setBarSpace(
            Math.max(1, Math.min(32, (el.clientWidth - 88) / bars.length)),
          );
          chart.scrollToRealTime();
        }
      };
      resize();
      observer = new ResizeObserver(resize);
      observer.observe(el);
    } catch {
      fail(true);
    }
    return () => {
      observer?.disconnect();
      instance.current = null;
      dispose(el);
    };
  }, [key, main, sub, red, large]);
  useEffect(() => {
    instance.current?.setLocale(zh ? "zh-CN" : "en-US");
  }, [zh]);
  const b =
    cursor || bars.find((b) => b.timestamp === Date.parse(day)) || bars.at(-1);
  return (
    <div onMouseLeave={() => move(undefined)}>
      <div
        style={{ ...hint, fontVariantNumeric: "tabular-nums", lineHeight: 1.8 }}
      >
        {date(b.timestamp)}
        {"　"}
        {(zh ? ["开", "高", "低", "收", "量"] : ["O", "H", "L", "C", "Vol"])
          .map(
            (v, i) =>
              v + " " + fmt([b.open, b.high, b.low, b.close, b.volume][i]),
          )
          .join("　")}
      </div>
      {error && (
        <div role="alert">{t("unavailable") + " · " + t("seeDaily")}</div>
      )}
      <div style={{ position: "relative" }}>
        <div
          data-kline=""
          onPointerDownCapture={(e) => {
            downX.current = e.clientX;
          }}
          onPointerUpCapture={(e) => {
            if (
              !news?.length ||
              selecting ||
              downX.current == null ||
              Math.abs(downX.current - e.clientX) > 4
            )
              return;
            const pos = instance.current?.convertFromPixel(
              { x: e.clientX - e.currentTarget.getBoundingClientRect().left },
              {},
            );
            if (bars[pos?.dataIndex])
              focus(
                new Date(bars[pos.dataIndex].timestamp)
                  .toISOString()
                  .slice(0, 10),
              );
          }}
          ref={ref}
          style={{
            height: error
              ? 0
              : large
                ? "min(65vh,750px)"
                : sub === "off"
                  ? 280
                  : 366,
            width: "100%",
          }}
        />
        {selecting && !error && (
          <div
            data-candle-range=""
            style={{
              position: "absolute",
              inset: 0,
              zIndex: 4,
              cursor: "crosshair",
              touchAction: "none",
              overflow: "hidden",
            }}
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              startX.current =
                e.clientX - e.currentTarget.getBoundingClientRect().left;
              paint(undefined);
            }}
            onPointerMove={(e) => drag(e)}
            onPointerUp={(e) => drag(e, true)}
            onPointerCancel={() => {
              startX.current = null;
              paint(undefined);
            }}
          >
            {pixels && (
              <div
                style={{
                  position: "absolute",
                  left: pixels[0],
                  width: Math.max(1, pixels[1] - pixels[0]),
                  height: "100%",
                  background: "#12998822",
                  borderInline: "1px solid #119887",
                  pointerEvents: "none",
                }}
              />
            )}
          </div>
        )}
      </div>
      {!error && !!news?.length && (
        <Track
          key={key + main + sub + red + large}
          events={news}
          {...{ bars, instance, day, focus, t, selecting, filter, setFilter }}
          tracking={ref.current?.clientHeight || (sub === "off" ? 280 : 366)}
        />
      )}
    </div>
  );
}
export function Quotes({
  day,
  inputActions,
  busy,
  news,
  focus,
  summary,
  preview,
  t,
  crypto,
  reportLang,
  question = "",
}) {
  const zh = t("language").startsWith("zh");
  const { market, matrix } = preview;
  const multi = market.lines.length > 1;
  const { fmt, date, pct } = formats(t);
  const [mode, select] = useState(
    multi || !market.lines[0].candles ? "indexed" : market.lines[0].name,
  );
  const [period, cycle] = useState(
    /周K|weekly/i.test(question)
      ? "W"
      : /月K|monthly/i.test(question)
        ? "M"
        : "D",
  );
  const [range, span] = useState(0);
  const [main, overlay] = useState(
    /boll/i.test(question) ? "BOLL" : /ema/i.test(question) ? "EMA" : "MA",
  );
  const [sub, pane] = useState(
    question.match(/MACD|RSI|KDJ/i)?.[0].toUpperCase() || "VOL",
  );
  const [red, flip] = useState(false);
  const [error, fail] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  const [large, expand] = useState(false);
  const modes = [
    ...(multi || !market.lines[0].candles
      ? [
          ["indexed", t("range")],
          ["drawdown", t("drawdown")],
          ...(matrix ? [["heat", t("correlation")]] : []),
          ...(crypto && market.lines.every((l) => l.volume)
            ? [["turnover", t("turnover")]]
            : []),
        ]
      : []),
    ...market.lines.filter((l) => l.candles).map((l) => [l.name, l.name]),
  ];
  const current = modes.some((m) => m[0] === mode) ? mode : modes[0][0];
  const line = market.lines.find((l) => l.name === current);
  const n = market.dates.length;
  const daily: Bar[] =
    line?.candles?.map(([open, high, low, volume, buy], i) => ({
      open,
      high,
      low,
      volume,
      buy,
      amount: line.volume?.[i],
      close: line.close[i],
      timestamp: Date.parse(market.dates[i]),
    })) || [];
  const last = daily.at(-1);
  const activeIndex = period === "D" && line ? market.dates.indexOf(day) : -1;
  const shown = activeIndex >= 0 ? daily[activeIndex] : last;
  const prev = activeIndex >= 0 ? daily[activeIndex - 1] : daily.at(-2);
  const change = shown && prev ? 100 * (shown.close / prev.close - 1) : 0;
  const options = windows(market.dates, crypto);
  for (const len of [20, 40, 60])
    if (n > len && !options.some((o) => o[0] === len))
      options.push([len, len + "D"]);
  const [filter, setFilter] = useState(0);
  const activeRange = options.some((o) => o[0] === range) ? range : 0;
  const asset = identity(line?.name || market.lines[0].name, crypto);
  const comparisons = modes.filter(
    ([id]) => !market.lines.some((l) => l.name === id),
  );
  const symbols = modes.filter(([id]) => !comparisons.some(([x]) => x === id));
  const levels =
    !multi && last
      ? (summary?.levels ?? []).filter((l) =>
          l.side === "support" ? l.price < last.close : l.price > last.close,
        )
      : [];
  const chosenLevels = levels.filter(
    (l) =>
      l.price >= Math.min(...daily.slice(-activeRange).map((b) => b.low)) &&
      l.price <= Math.max(...daily.slice(-activeRange).map((b) => b.high)),
  );
  const analysis = multi
    ? comparative(
        market.lines,
        (reportLang ?? replyLanguage(question || "")) === "zh",
      )
    : summary?.lead;
  const shares =
    multi && crypto
      ? market.lines.map((l) => {
          const total = l.volume?.reduce((a, b) => a + b, 0);
          if (!total || !l.candles?.every((c) => c[4] != null)) return null;
          const bought = l.candles.reduce((v, c) => v + c[4], 0);
          return (
            identity(l.name, true).code +
            " " +
            ((100 * bought) / total).toLocaleString(t.lang, {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }) +
            "%"
          );
        })
      : [];
  const showAnalysis =
    !!summary &&
    !!analysis &&
    (multi ||
      levels.length ||
      preview.grid?.length > 1 ||
      /分析|风险|回撤|支撑|趋势|analy|risk|drawdown/i.test(
        question.replace(/AI (US Stock|Crypto) Analysis/gi, ""),
      ));
  const choose = (id) => {
    fail(false);
    select(id);
  };
  const sliced = daily.slice(-activeRange);
  const bars = aggregate(sliced, period);
  const amount = sliced.reduce((a, b) => a + (b.amount ?? 0), 0);
  const ratio =
    amount > 0 && sliced.every((b) => b.buy != null && b.amount != null)
      ? (100 * sliced.reduce((a, b) => a + b.buy!, 0)) / amount
      : null;
  const insufficient =
    (main === "BOLL" && bars.length < 20) ||
    (sub === "MACD" && bars.length < 35) ||
    (sub === "RSI" && bars.length < 7) ||
    (sub === "KDJ" && bars.length < 9) ||
    (main === "MA" && bars.length < 5);
  const [selecting, arm] = useState(false);
  const [selection, save] = useState<number[]>();
  const clear = () => {
    arm(false);
    save(undefined);
  };
  useEffect(clear, [period, current, activeRange, large, main, sub]);
  const embedded = !!last && period === "D" && !error;
  const signalData =
    line && period === "D"
      ? evidence(
          market.dates,
          [{ l: line }],
          news,
          false,
          crypto,
          n - sliced.length,
        )
      : null;
  const trackEvents = signalData
    ? [
        ...signalData.marks.map((m) => ({
          date: m.date,
          delta: m.delta,
          type: 0,
        })),
        ...Array.from(
          new Set(
            signalData.sources.filter((x) => x.s.checked).map((x) => x.s.date),
          ),
        )
          .filter((d) => sliced.some((b) => b.timestamp === Date.parse(d)))
          .map((date) => ({
            date,
            type: 1,
            review:
              signalData.sources.find((x) => x.s.checked && x.s.date === date)
                ?.type === 1,
            topic: topicIndex(
              signalData.sources.find((x) => x.s.checked && x.s.date === date)
                ?.s.title || "",
            ),
          })),
      ]
    : [];
  useEffect(() => {
    setFilter(0);
    focus("");
  }, [period, current, activeRange]);
  const body = (
    <div
      data-quotes=""
      style={{ fontVariantNumeric: "tabular-nums", minWidth: 0 }}
    >
      <div style={{ ...row, gap: 6, justifyContent: "space-between" }}>
        {multi ? (
          <Buttons
            options={[
              [comparisons[0][0], t("compare")],
              ...symbols.map(([id]) => [id, identity(id, crypto).code]),
            ]}
            value={line ? current : comparisons[0][0]}
            select={choose}
          />
        ) : (
          <Identity asset={asset} t={t} crypto={crypto} />
        )}
        <div style={{ ...row, gap: 6, marginLeft: "auto" }}>
          <LanguageMenu t={t} />
          <button
            type="button"
            style={{ ...control, color: accent }}
            onClick={() => {
              if (large) modal.current?.close();
              else {
                expand(true);
                modal.current?.showModal();
              }
            }}
          >
            {large ? t("back") + " ×" : t("enlargeChart") + " ↗"}
          </button>
        </div>
      </div>
      {multi && line && (
        <div style={{ marginTop: 14 }}>
          <Identity {...{ asset, t, crypto }} />
        </div>
      )}
      {!line && (
        <div
          style={{
            ...row,
            justifyContent: "space-between",
            margin: "12px 0 8px",
          }}
        >
          <Select
            label={t("comparison")}
            items={comparisons}
            value={current}
            set={choose}
          />
          <span style={hint}>
            {localDate(t, market.dates[0])} –{" "}
            {localDate(t, market.dates.at(-1))} · {n} {t("calendarDays")}
          </span>
        </div>
      )}
      {last ? (
        <>
          <div
            style={{
              ...row,
              gap: 10,
              margin: "12px 0 15px",
              alignItems: "baseline",
            }}
          >
            <strong
              style={{
                fontSize: 28,
                fontWeight: 680,
                letterSpacing: "-.8px",
                lineHeight: 1.1,
              }}
            >
              {fmt(shown.close)}
            </strong>
            <span style={hint}>{asset.currency}</span>
            <span
              style={{
                color:
                  change === 0
                    ? "inherit"
                    : change > 0 !== red
                      ? "#078c72"
                      : "#de5160",
                fontWeight: 620,
                fontSize: 14,
              }}
            >
              {prev ? pct(change) : "—"}{" "}
              <span style={{ fontSize: 11 }}>{t("dayChange")}</span>
            </span>
            <span style={{ ...hint, marginLeft: "auto" }}>
              {localDate(t, shown.timestamp)} · {t("close")}
            </span>
          </div>
          <div
            style={{
              ...row,
              gap: 6,
              justifyContent: "space-between",
              marginBottom: 10,
            }}
          >
            <Buttons
              options={[...options, [0, words(t.lang).all]]}
              value={activeRange}
              select={span}
            />
            <div style={{ ...row, gap: 5 }}>
              <Select
                label={t("interval")}
                items={[
                  ["D", t("daily")],
                  ["W", t("weekly")],
                  ["M", t("monthly")],
                ]}
                value={period}
                set={cycle}
              />
              <Select
                label={t("overlay")}
                items={[
                  ["MA", "MA 5/20/60"],
                  ["EMA", "EMA"],
                  ["BOLL", "BOLL"],
                  ["off", t("off")],
                ]}
                value={main}
                set={overlay}
              />
              <Select
                label={t("indicator")}
                items={[
                  ["VOL", t("volume")],
                  ["MACD", "MACD"],
                  ["KDJ", "KDJ"],
                  ["RSI", "RSI"],
                  ["off", t("noSub")],
                ]}
                value={sub}
                set={pane}
              />
              <button type="button" style={control} onClick={() => flip(!red)}>
                {red ? t("red") : t("green")}
              </button>
            </div>
          </div>
          {insufficient && <div style={hint}>{t("bars")}</div>}
          {embedded && !busy && (
            <button
              type="button"
              data-select-k=""
              aria-pressed={selecting}
              style={{
                ...control,
                color: selecting ? "white" : accent,
                background: selecting ? "#117769" : "#149a8914",
                marginBlock: 5,
              }}
              onClick={() => {
                focus("");
                if (selecting) clear();
                else arm(true);
              }}
            >
              {selecting ? "✓ " : "⌖ "}
              {words(t.lang).range}
            </button>
          )}
          <Canvas
            selecting={selecting && embedded}
            onSpan={(pair) => {
              focus("");
              save(pair.map((i) => n - sliced.length + i));
            }}
            day={day}
            filter={filter}
            setFilter={setFilter}
            news={trackEvents}
            focus={focus}
            levels={chosenLevels}
            {...{ bars, main, sub, red, large, zh, t }}
          />
          {!busy && embedded && (
            <Explorer
              embedded
              filter={filter}
              setFilter={setFilter}
              selection={selection}
              clear={clear}
              plugin="AI US Stock Analysis"
              activeName={line?.name}
              windowSize={activeRange}
              {...{
                preview,
                t,
                news,
                day,
                focus,
                inputActions,
                question,
                crypto,
              }}
            />
          )}
          <div style={hint}>
            {date(sliced[0].timestamp)} – {date(last.timestamp)} ·{" "}
            {sliced.length} {t("sessions")}
            {period !== "D" && " · " + t("partialPeriod")}
          </div>
          {ratio != null && (
            <div style={{ marginTop: 13 }}>
              <div
                style={{
                  ...row,
                  justifyContent: "space-between",
                  fontSize: 12,
                }}
              >
                <span>
                  {t("buy")}{" "}
                  {ratio.toLocaleString(t.lang, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                  %
                </span>
                <span>
                  {t("sell")}{" "}
                  {(100 - ratio).toLocaleString(t.lang, {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                  %
                </span>
              </div>
              <div
                style={{
                  background: red ? "#099982" : "#e35360",
                  borderRadius: 5,
                  overflow: "hidden",
                  height: 5,
                  marginTop: 6,
                }}
              >
                <div
                  style={{
                    background: red ? "#e35360" : "#099982",
                    width: ratio + "%",
                    height: 5,
                  }}
                />
              </div>
            </div>
          )}
        </>
      ) : error ? (
        <small>{t("seeDaily")}</small>
      ) : (
        <MarketChart
          mode={current}
          preview={preview}
          t={t}
          expanded
          onError={fail}
          tiles={false}
          focus={null}
        />
      )}
      {showAnalysis && (!multi || !line) && (
        <section
          data-insight=""
          style={{
            marginTop: 16,
            borderTop: rule,
            paddingTop: 14,
            fontSize: 13,
            lineHeight: 1.7,
          }}
        >
          <div style={{ ...row, gap: 9, marginBottom: 5 }}>
            <strong style={{ color: accent }}>
              {multi ? t("highlights") : t("insights")}
            </strong>
            {!multi && activeRange > 0 && (
              <span style={hint}>
                {t("periodFull")} · {localDate(t, market.dates[0])} –{" "}
                {localDate(t, market.dates.at(-1))}
              </span>
            )}
          </div>
          {analysis}
          {shares.length > 0 && shares.every(Boolean) && (
            <div style={{ ...hint, marginTop: 5 }}>
              {t("buyShare")}　{shares.join(" · ")}
            </div>
          )}
          {levels.length > 0 && (
            <div
              style={{
                display: "grid",
                gridTemplateColumns:
                  "repeat(auto-fit,minmax(min(100%,215px),1fr))",
                gap: 12,
                marginTop: 10,
              }}
            >
              {levels.map((l) => {
                const support = l.side === "support";
                return (
                  <div
                    key={l.side}
                    style={{
                      borderLeft:
                        "2px solid " + (support ? "#17857b" : "#cd7a22"),
                      paddingLeft: 10,
                    }}
                  >
                    {support ? t("support") : t("resistance")}{" "}
                    <strong>{fmt(l.price)}</strong>
                    <div style={hint}>{l.basis}</div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
      {!busy && !embedded && (
        <Explorer
          plugin="AI US Stock Analysis"
          activeName={line?.name}
          windowSize={activeRange}
          {...{ preview, t, news, day, focus, inputActions, question, crypto }}
        />
      )}
    </div>
  );
  return (
    <>
      {!large && body}
      <dialog
        ref={modal}
        onClose={() => expand(false)}
        style={{
          width: "min(1180px,96vw)",
          margin: "auto",
          border: rule,
          borderRadius: 15,
          padding: 18,
          background: "light-dark(white,#171a21)",
          color: "inherit",
          maxHeight: "94vh",
          overflow: "auto",
        }}
      >
        {large && body}
      </dialog>
    </>
  );
}

function Identity({ asset, t, crypto }) {
  return (
    <div style={{ ...row, gap: 10 }}>
      <span
        aria-hidden="true"
        style={{
          display: "grid",
          placeItems: "center",
          height: 36,
          width: 36,
          borderRadius: crypto ? "50%" : 10,
          fontWeight: 700,
          fontSize: 18,
          color: "white",
          background: asset.color,
        }}
      >
        {asset.mark}
      </span>
      <div>
        <div style={{ ...row, gap: 9 }}>
          <strong style={{ fontSize: 16, letterSpacing: "-.25px" }}>
            {asset.symbol}
          </strong>
          <span style={{ ...hint, fontSize: 13 }}>{asset.name}</span>
        </div>
        <div style={{ ...hint, fontSize: 11 }}>
          {crypto ? t("spot") + " · UTC" : t("stock") + " · " + t("adjusted")}
        </div>
      </div>
    </div>
  );
}
