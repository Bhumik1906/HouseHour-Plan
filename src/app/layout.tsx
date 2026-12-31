import type { Metadata, Viewport } from "next";
import { DM_Sans, Fraunces } from "next/font/google";
import "./globals.css";
import { brandConfig } from "@/lib/brand";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

const dmSans = DM_Sans({
  subsets: ["latin"],
  variable: "--font-sans-body",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  display: "swap",
});

const siteDescription =
  "Give today’s guests a reason to come back when your café is quiet. You choose the reward and set the spending limit.";

export const metadata: Metadata = {
  metadataBase: new URL(
    brandConfig.siteUrl.startsWith("http")
      ? brandConfig.siteUrl
      : "https://househour.vercel.app"
  ),
  title: {
    default: `${brandConfig.name} — See you Wednesday`,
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
    title: `${brandConfig.name} — See you Wednesday.`,
    description: siteDescription,
    url: "/",
    images: [
      {
        url: "/images/hero-table-desktop.jpg",
        width: 1280,
        height: 720,
        alt: "Late afternoon sunlight across a worn oak café table with an iced cold coffee",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${brandConfig.name} — See you Wednesday.`,
    description: siteDescription,
    images: ["/images/hero-table-desktop.jpg"],
  },
  robots: brandConfig.isPreview
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#1B1410",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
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
            className="w-full bg-[var(--warn-bg)] border-b border-[var(--warn-border)] text-[var(--warn-ink)] text-xs font-medium px-4 py-1.5 text-center relative z-50"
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
