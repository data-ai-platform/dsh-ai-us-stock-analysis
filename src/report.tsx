import { useState } from "react";
import { chartLabels, cardGrid, takeaway } from "./presentation.ts";
export function Report({ summary, t, href, icon, crypto }) {
  const { charts, dates, title } = summary;
  const [index, select] = useState(0),
    [failed, fail] = useState(false);
  const zh = t("language") === "zh";
  const grid = cardGrid(summary.grid, zh, crypto);
  const tabs = chartLabels(charts, zh);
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
        {icon}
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
            fontSize: 16,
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
                        whiteSpace: "normal",
                        overflowWrap: "normal",
                        textAlign: j ? "right" : "left",
                        fontWeight: 600,
                        padding: "8px clamp(3px, calc(4cqi - 11px), 10px)",
                      }}
                    >
                      {v}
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
                          whiteSpace:
                            j || summary.timeline ? "nowrap" : "normal",
                          overflowWrap: "normal",
                          textAlign: j ? "right" : "left",
                          padding: "8px clamp(3px, calc(4cqi - 11px), 10px)",
                          borderTop: divider,
                          fontWeight: j ? 600 : 400,
                          background:
                            summary.timeline && i === 0 ? tint : undefined,
                        }}
                      >
                        {v}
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
                <span style={label}>{tabs[0]}</span>
              ) : (
                charts.map((c, i) => (
                  <button
                    type="button"
                    key={c.src}
                    title={zh ? tabs[i] : c.alt}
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
                    {tabs[i]}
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
                  alt={tabs[index] || t("chartLabel")}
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
          whiteSpace: "normal",
          overflowWrap: "normal",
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
