import { ImageResponse } from "next/og";

export const alt = "Mike Buesch | DACH Customer Success Command Center";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#fcfaf7",
          padding: "56px 64px",
          fontFamily: "Georgia, serif",
          color: "#1f1f1f",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", borderBottom: "1px solid #ebe6e0", paddingBottom: "22px" }}>
          <span style={{ fontSize: "28px", fontWeight: 600 }}>Mike Buesch</span>
          <span style={{ fontSize: "16px", fontFamily: "sans-serif", color: "#666666" }}>
            cs.mikebuesch.com · DE / EN
          </span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "980px" }}>
          <div style={{ fontSize: "52px", fontWeight: 600, lineHeight: 1.12, letterSpacing: "-0.025em" }}>
            DACH Customer Success Command Center
          </div>
          <div style={{ fontSize: "23px", fontFamily: "sans-serif", color: "#666666", lineHeight: 1.45 }}>
            Live GA4, GTM &amp; GDPR Scanner · SPICED Pre-Call Briefs · €2.42M ARR &amp; NRR Simulator · EBR Studio
          </div>
        </div>

        <div style={{ display: "flex", gap: "20px", fontFamily: "sans-serif" }}>
          {[
            { k: "PORTFOLIO ENGINE", v: "€2.42M ARR" },
            { k: "LIVE SCANNER", v: "47 DACH Signals" },
            { k: "PRE-CALL AGENT", v: "SPICED (DE/EN)" },
            { k: "TRACK RECORD", v: "1,400+ Consults" },
          ].map((stat) => (
            <div
              key={stat.k}
              style={{
                flex: 1,
                backgroundColor: "#1f1f1f",
                color: "#fcfaf7",
                borderRadius: "8px",
                padding: "18px 22px",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <span style={{ fontSize: "12px", color: "#a8a29c", letterSpacing: "0.08em" }}>{stat.k}</span>
              <span style={{ fontSize: "24px", fontWeight: 600, marginTop: "6px" }}>{stat.v}</span>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
