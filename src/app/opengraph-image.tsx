import { ImageResponse } from "next/og";

export const alt = "DACH Customer Success Command Center — Mike Buesch";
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
          backgroundColor: "#f8f7f4",
          padding: "56px 64px",
          fontFamily: "sans-serif",
          color: "#14171a",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "10px",
                backgroundColor: "#0f4c5c",
                color: "#ffffff",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 700,
                fontSize: "20px",
              }}
            >
              MB
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "22px", fontWeight: 700 }}>Mike Buesch</span>
              <span style={{ fontSize: "15px", color: "#525b65" }}>cs.mikebuesch.com</span>
            </div>
          </div>
          <div
            style={{
              backgroundColor: "#e7f1f3",
              color: "#0f4c5c",
              padding: "8px 18px",
              borderRadius: "8px",
              fontSize: "16px",
              fontWeight: 600,
            }}
          >
            DE / EN Live Platform
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "16px", maxWidth: "980px" }}>
          <div style={{ fontSize: "52px", fontWeight: 700, lineHeight: 1.12, letterSpacing: "-0.02em" }}>
            DACH Customer Success Command Center + Live Pre-Call Agent
          </div>
          <div style={{ fontSize: "24px", color: "#525b65", lineHeight: 1.4 }}>
            Live GA4 / GTM / GDPR Scanner · AI SPICED Briefs · €2.42M ARR &amp; NRR Simulator · Board-Ready EBR Studio
          </div>
        </div>

        <div style={{ display: "flex", gap: "20px" }}>
          {[
            { k: "Managed Book", v: "€2.42M ARR" },
            { k: "MarTech Scanner", v: "47 DACH Signals" },
            { k: "Live Briefs", v: "SPICED (DE/EN)" },
            { k: "Track Record", v: "1,400+ Consults" },
          ].map((stat) => (
            <div
              key={stat.k}
              style={{
                flex: 1,
                backgroundColor: "#ffffff",
                border: "1px solid #e5e4df",
                borderRadius: "12px",
                padding: "18px 22px",
                display: "flex",
                flexDirection: "column",
              }}
            >
              <span style={{ fontSize: "14px", color: "#7c8691" }}>{stat.k}</span>
              <span style={{ fontSize: "24px", fontWeight: 700, color: "#0f4c5c", marginTop: "4px" }}>
                {stat.v}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
