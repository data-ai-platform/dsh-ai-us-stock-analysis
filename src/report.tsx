import { useState } from "react";
const labels = {
  Date: "日期",
  Advancers: "上涨",
  Decliners: "下跌",
  Unchanged: "平盘",
  "Avg Return": "平均涨跌幅",
  "Median Return": "涨跌幅中位数",
  Metric: "指标",
  "Total return": "累计收益",
  "Interval return": "区间收益",
  "Annualized volatility": "年化波动率",
  "Max drawdown": "最大回撤",
  "Normalized price trend": "归一化走势",
  "Correlation heatmap": "相关性热力图",
  "Drawdown chart": "回撤曲线",
  "US Equity Market Breadth": "市场涨跌分布",
};
const num = (s: string) => Number(s?.replace(/[,％%]/g, "").replace("−", "-"));
function takeaway({ grid, lead }, zh, crypto) {
  if (!zh || !grid.length) return lead;
  const [heads, ...rows] = grid;
  if (
    !crypto &&
    heads[0] === "Date" &&
    heads.includes("Advancers") &&
    heads.includes("Decliners")
  ) {
    const day = rows[0];
    const up = num(day[heads.indexOf("Advancers")]),
      down = num(day[heads.indexOf("Decliners")]);
    if (up > 0 && down > 0 && up !== down) {
      const ratio = Math.max(up, down) / Math.min(up, down);
      if (ratio > 1.1)
        return (
          day[0].replace(/^(\d{1,2})-(\d{1,2})$/, "$1 月 $2 日") +
          "，美股" +
          (up > down ? "上涨家数约为下跌家数的 " : "下跌家数约为上涨家数的 ") +
          ratio.toFixed(1) +
          " 倍。"
        );
    }
  }
  const ret = rows.find((r) => /^(total|interval) return$/i.test(r[0]));
  if (
    ret &&
    heads.length > 2 &&
    ret.length === heads.length &&
    ret.slice(1).every((x) => /^[−+\d.-]+%$/.test(x) && Number.isFinite(num(x)))
  ) {
    const items = ret
      .slice(1)
      .map((v, i) => ({ v, name: heads[i + 1] }))
      .sort((a, b) => num(b.v) - num(a.v));
    const a = items[0],
      b = items.at(-1);
    if (num(a.v) < 0 && num(a.v) !== num(b.v))
      return (
        "表中" +
        (crypto ? "币种" : "标的") +
        "均下跌，" +
        a.name +
        " 跌幅最小（" +
        a.v.slice(1) +
        "），" +
        b.name +
        " 跌幅最大（" +
        b.v.slice(1) +
        "）。"
      );
    if (num(a.v) !== num(b.v))
      return (
        "表中区间收益最高的是 " +
        a.name +
        "（" +
        a.v +
        "），最低的是 " +
        b.name +
        "（" +
        b.v +
        "）。"
      );
  }
  return lead;
}
export function Report({ summary, t, href, brand, crypto }) {
  const { grid, charts, dates, title } = summary;
  const [index, select] = useState(0),
    [failed, fail] = useState(false);
  const zh = t("language") === "zh";
  const local = (s: string) => (zh && Object.hasOwn(labels, s) ? labels[s] : s);
  const accent = crypto ? "#5242b4" : "#056961";
  const tint = crypto ? "#8873dc19" : "#07988115";
  const label = {
    fontSize: 12,
    fontWeight: 600,
    letterSpacing: ".03em",
    opacity: 0.74,
  };
  const divider = "1px solid #8592a332";
  const chart = charts[index] || charts[0];
  const finding = takeaway(summary, zh, crypto);
  return (
    <section
      style={{
        maxWidth: 720,
        containerType: "inline-size",
        minWidth: 0,
        margin: "12px 0",
        border: "1px solid #8391a54d",
        borderRadius: 18,
        overflow: "hidden",
        fontSize: 14,
        lineHeight: 1.5,
        overflowWrap: "anywhere",
        color: "inherit",
        background: "var(--dsw-alias-bg-layer-1,transparent)",
      }}
    >
      <header
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "6px 12px",
          padding: "12px 18px",
          borderBottom: divider,
          background: "linear-gradient(110deg," + tint + ", transparent)",
        }}
      >
        {brand}
        <strong style={{ fontSize: 14 }}>{t("product")}</strong>
        <span
          style={{
            marginLeft: "auto",
            fontSize: 12,
            opacity: 0.78,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {dates || t("source")}
        </span>
      </header>
      <div style={{ padding: "16px 18px 12px" }}>
        <div style={label}>{t("insight")}</div>
        <div
          style={{
            fontSize: 17,
            fontWeight: 600,
            lineHeight: 1.5,
            marginTop: 4,
          }}
        >
          {finding || title || t("fallback")}
        </div>
        {!!grid.length && (
          <div
            style={{
              marginTop: 14,
              overflowX: "auto",
              borderRadius: 10,
              border: divider,
            }}
          >
            <table
              style={{
                width: "100%",
                fontSize: "clamp(11px, 3.3cqi, 13px)",
                borderCollapse: "collapse",
                color: "inherit",
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}
            >
              <thead>
                <tr>
                  {grid[0].map((v, j) => (
                    <th
                      key={j}
                      style={{
                        background: tint,
                        textAlign: j ? "right" : "left",
                        fontWeight: 600,
                        padding: "8px clamp(3px, calc(4cqi - 11px), 10px)",
                      }}
                    >
                      {local(v)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {grid.slice(1).map((r, i) => (
                  <tr key={i}>
                    {r.map((v, j) => (
                      <td
                        key={j}
                        style={{
                          textAlign: j ? "right" : "left",
                          padding: "8px clamp(3px, calc(4cqi - 11px), 10px)",
                          borderTop: divider,
                          fontWeight: j ? 600 : 400,
                        }}
                      >
                        {j ? v : local(v)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {chart && (
          <div style={{ marginTop: 15 }}>
            <div
              style={{
                display: "flex",
                gap: 6,
                alignItems: "center",
                flexWrap: "wrap",
                marginBottom: 8,
              }}
            >
              {charts.length === 1 ? (
                <span style={label}>{local(chart.alt) || t("chartLabel")}</span>
              ) : (
                charts.map((c, i) => (
                  <button
                    type="button"
                    key={c.src}
                    aria-pressed={index === i}
                    onClick={() => {
                      select(i);
                      fail(false);
                    }}
                    style={{
                      font: "inherit",
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                      color: index === i ? "white" : "inherit",
                      background: index === i ? accent : "transparent",
                      padding: "6px 11px",
                      border: divider,
                      borderRadius: 20,
                    }}
                  >
                    {local(c.alt) || t("chartLabel") + " " + (i + 1)}
                  </button>
                ))
              )}
            </div>
            {failed ? (
              <a
                href={href}
                target="_blank"
                rel="noreferrer"
                style={{ color: "inherit" }}
              >
                {t("chart")} ↗
              </a>
            ) : (
              <a
                href={chart.src}
                target="_blank"
                rel="noreferrer"
                title={t("enlarge")}
              >
                <img
                  key={chart.src}
                  src={chart.src}
                  alt={chart.alt || t("chartLabel")}
                  referrerPolicy="no-referrer"
                  onError={() => fail(true)}
                  style={{
                    display: "block",
                    width: "100%",
                    maxHeight: 275,
                    objectFit: "contain",
                    background: "#fff",
                    borderRadius: 9,
                    cursor: "zoom-in",
                  }}
                />
              </a>
            )}
          </div>
        )}
      </div>
      <footer
        style={{
          display: "flex",
          alignItems: "center",
          flexWrap: "wrap",
          justifyContent: "space-between",
          padding: "14px 18px",
          gap: 12,
          borderTop: divider,
          background: tint,
        }}
      >
        <div style={{ flex: "1 1 190px" }}>
          <strong style={{ fontSize: 13 }}>{t("more")}</strong>
          <div style={{ fontSize: 12, opacity: 0.72, marginTop: 3 }}>
            {t("source")} · {t("research")}
          </div>
        </div>
        <a
          href={href}
          target="_blank"
          rel="noreferrer"
          style={{
            display: "inline-flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 12,
            background: accent,
            borderRadius: 10,
            fontSize: 14,
            lineHeight: 1.4,
            fontWeight: 600,
            color: "#fff",
            textDecoration: "none",
            padding: "11px 16px",
          }}
        >
          {t("full")} <span aria-hidden="true">↗</span>
        </a>
      </footer>
    </section>
  );
}
