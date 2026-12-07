import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { SiteMenu } from "@/components/context";
import { Start } from "@/components/start";
import "./globals.css";

const about = "Design and send invoices, quotes, receipts and purchase orders. Sixty editable templates, GST worked out as you type, and print-ready PDFs.";
// Link previews need an absolute address. Set NEXT_PUBLIC_SITE_URL when you deploy.
const site = process.env.NEXT_PUBLIC_SITE_URL ?? (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "https://billuxe-website.vercel.app");

export const metadata: Metadata = {
  metadataBase: new URL(site), title: { default: "Billuxe, the invoice studio", template: "%s | Billuxe" }, description: about, applicationName: "Billuxe",
  openGraph: { type: "website", siteName: "Billuxe" }, twitter: { card: "summary_large_image" }, formatDetection: { telephone: false },
};
export const viewport: Viewport = { themeColor: "#08080a", colorScheme: "dark", viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preload" href="/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="preload" href="/fonts/playfair-display-latin-wght-normal.woff2" as="font" type="font/woff2" crossOrigin="anonymous" />
        <link rel="stylesheet" href="/fonts/fonts.css" precedence="default" />
        {/* The browser may offer installation before the page is interactive, so the offer is kept for later. */}
        <script dangerouslySetInnerHTML={{ __html: 'addEventListener("beforeinstallprompt",function(e){e.preventDefault();window.__install=e;dispatchEvent(new Event("installready"))})' }} />
      </head>
      <body>{children}<SiteMenu /><Start /></body>
    </html>
  );
}
