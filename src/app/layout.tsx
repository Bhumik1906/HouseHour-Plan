import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Manrope } from "next/font/google";
import "./globals.css";
import { brandConfig } from "@/lib/brand";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { OpeningIntro } from "@/components/opening-intro";

const manrope = Manrope({
  subsets: ["latin"],
  variable: "--font-sans-body",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-display",
  weight: ["400"],
  style: ["normal", "italic"],
  display: "swap",
});

const siteDescription =
  "Turn quiet café afternoons into return visits. Create recurring offers, approve reward budgets in integer paise, and verify every pass once at the counter.";

export const metadata: Metadata = {
  metadataBase: new URL(
    brandConfig.siteUrl.startsWith("http")
      ? brandConfig.siteUrl
      : "https://househour.vercel.app"
  ),
  title: {
    default: `${brandConfig.name} — Make quiet hours worth coming back for`,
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
    title: `${brandConfig.name} — The Return Ritual`,
    description: siteDescription,
    url: "/",
    images: [
      {
        url: "/images/hero-table-desktop.jpg",
        width: 1280,
        height: 720,
        alt: "Late afternoon light across a warm oak café table",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: `${brandConfig.name} — Make quiet hours worth coming back for`,
    description: siteDescription,
    images: ["/images/hero-table-desktop.jpg"],
  },
  robots: brandConfig.isPreview
    ? { index: false, follow: false }
    : { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#F3F0E9",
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
    <html
      lang="en"
      className={`${manrope.variable} ${instrumentSerif.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if(location.pathname!=='/'||matchMedia('(prefers-reduced-motion: reduce)').matches||sessionStorage.getItem('hh_intro_seen_v7')==='1'){document.documentElement.setAttribute('data-hh-intro-skip','1');}}catch(e){}})();`,
          }}
        />
      </head>
      <body className="min-h-screen flex flex-col bg-[var(--bg)] text-[var(--ink)] antialiased">
        <OpeningIntro />
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        <SiteHeader />
        <main id="main-content" className="flex-1 w-full">
          {children}
        </main>
        <SiteFooter />
      </body>
    </html>
  );
}
