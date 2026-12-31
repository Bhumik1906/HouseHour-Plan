import type { Metadata, Viewport } from "next";
import { DM_Sans, Instrument_Serif } from "next/font/google";
import "./globals.css";
import { brandConfig } from "@/lib/brand";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-dm-sans",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-instrument-serif",
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

const siteDescription =
  "Offer a return pass after a paid visit. Set a reward budget and track pass redemptions on quiet afternoons.";

export const metadata: Metadata = {
  metadataBase: new URL(
    brandConfig.siteUrl.startsWith("http")
      ? brandConfig.siteUrl
      : "https://househour.vercel.app"
  ),
  title: {
    default: `${brandConfig.name} — Turn quiet hours into return visits`,
    template: `%s | ${brandConfig.name}`,
  },
  description: siteDescription,
  applicationName: brandConfig.name,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    siteName: brandConfig.name,
    title: `${brandConfig.name} — Turn quiet hours into return visits.`,
    description: siteDescription,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: `${brandConfig.name} — Turn quiet hours into return visits`,
    description: siteDescription,
  },
  robots: brandConfig.isPreview
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#081F1C",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${instrumentSerif.variable}`}>
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {brandConfig.isPreview && (
          <div
            role="note"
            className="w-full bg-[var(--warn-bg)] border-b border-[var(--warn-border)] text-[var(--warn-ink)] text-xs font-medium px-4 py-1.5 text-center"
          >
            Preview environment — isolated test data only.
          </div>
        )}
        <SiteHeader />
        <main id="main-content" className="flex-1 w-full">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
