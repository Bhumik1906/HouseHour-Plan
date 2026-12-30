import type { Metadata, Viewport } from "next";
import { Inter, Newsreader } from "next/font/google";
import "./globals.css";
import { brandConfig } from "@/lib/brand";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  variable: "--font-newsreader",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: `${brandConfig.name} — Turn quiet cafe hours into repeat visits`,
    template: `%s | ${brandConfig.name}`,
  },
  description:
    "Give guests a reason to come back on Wednesday. HouseHour edits your café’s footage, runs a return offer within an agreed reward budget, and shows how many extra orders cover the cost.",
  applicationName: brandConfig.name,
  robots: brandConfig.isPreview
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#FAF9F6",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${newsreader.variable}`}>
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] antialiased">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {brandConfig.isPreview && (
          <div
            role="note"
            className="w-full bg-[var(--warn-bg)] border-b border-[var(--warn-border)] text-[var(--warn-ink)] text-xs font-medium px-4 py-1.5 text-center"
          >
            Preview environment ({brandConfig.releaseVersion}) — use fictional contact details when testing.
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
