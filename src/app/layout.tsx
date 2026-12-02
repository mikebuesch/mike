import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "DACH Customer Success Command Center — Mike Buesch",
  description:
    "Interactive DACH Customer Success OS & Live MarTech/GDPR Pre-Call Intelligence Agent by Mike Buesch. Analyze any public domain for GA4, GTM, CMPs & Consent Mode v2, simulate a €2.42M ARR portfolio, and launch board-ready DE/EN EBRs.",
  metadataBase: new URL("https://cs.mikebuesch.com"),
  openGraph: {
    title: "DACH Customer Success Command Center + Live Pre-Call Agent",
    description:
      "Test the live MarTech & GDPR domain scanner, explore the €2.42M ARR DACH portfolio & What-If NRR Simulator, and generate bilingual DE/EN SPICED Pre-Call Briefs.",
    url: "https://cs.mikebuesch.com",
    siteName: "Mike Buesch — DACH CS OS",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "DACH CS Command Center + Live Pre-Call Agent | Mike Buesch",
    description:
      "Live GA4/GTM/CMP website scanner, €2.42M ARR/NRR portfolio engine, Signals Over Statements playbooks, and EBR Studio.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${inter.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} antialiased`}
      >
        {children}
      </body>
    </html>
  );
}
