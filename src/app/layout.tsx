import type { Metadata } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "Mike Buesch | DACH Customer Success Command Center",
  description:
    "Interactive DACH Customer Success OS & Live MarTech/GDPR Pre-Call Intelligence Agent by Mike Buesch. Analyze any public domain for GA4, GTM, CMPs & Consent Mode v2, model a simulated €2.42M ARR portfolio, and launch board-ready DE/EN EBRs.",
  metadataBase: new URL("https://cs.mikebuesch.com"),
  openGraph: {
    title: "Mike Buesch | DACH Customer Success Command Center",
    description:
      "Live MarTech & GDPR domain scanner, simulated €2.42M ARR DACH portfolio & NRR Simulator, Signals Over Statements playbooks, and EBR Studio.",
    url: "https://cs.mikebuesch.com",
    siteName: "Mike Buesch",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Mike Buesch | DACH CS Command Center",
    description:
      "Live GA4/GTM/CMP website scanner, simulated €2.42M ARR/NRR portfolio engine, Signals Over Statements playbooks, and EBR Studio.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${lora.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
