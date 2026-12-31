import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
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

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const siteDescription =
  "Give guests a reason to return on Wednesday. HouseHour edits your café’s Reels and runs a return offer for your quiet hours within your reward budget.";

export const metadata: Metadata = {
  metadataBase: new URL(
    brandConfig.siteUrl.startsWith("http")
      ? brandConfig.siteUrl
      : "https://househour.vercel.app"
  ),
  title: {
    default: `${brandConfig.name} — Turn quiet cafe hours into repeat visits`,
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
    title: `${brandConfig.name} — Give guests a reason to return on Wednesday.`,
    description: siteDescription,
    url: "/",
  },
  twitter: {
    card: "summary",
    title: `${brandConfig.name} — Turn quiet cafe hours into repeat visits`,
    description: siteDescription,
  },
  robots: brandConfig.isPreview
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#FAF9F3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${dmSans.variable} ${fraunces.variable}`}>
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {brandConfig.isPreview && (
          <div
            role="note"
            className="w-full bg-[var(--warn-bg)] border-b border-[var(--warn-border)] text-[var(--warn-ink)] text-xs font-medium px-4 py-1.5 text-center"
          >
            Preview environment ({brandConfig.releaseVersion}) — use isolated fictional data when testing.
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
