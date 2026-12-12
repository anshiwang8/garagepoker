import type { Metadata, Viewport } from "next";
import { Fraunces, Instrument_Sans } from "next/font/google";
import { ERROR_BANNER_SCRIPT } from "@/lib/errorBanner";
import { PREFS_SCRIPT } from "@/lib/prefsScript";
import "./globals.css";

/** Interface text: compact, clear at small sizes, with a condensed width for name plates. */
const ui = Instrument_Sans({
  variable: "--font-ui",
  subsets: ["latin"],
  axes: ["wdth"],
  display: "swap",
});

/** The display face: wordmark, the pot, big amounts and card ranks. */
const serif = Fraunces({
  variable: "--font-serif",
  subsets: ["latin"],
  axes: ["opsz", "SOFT"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "GaragePoker",
  description: "Private poker tables for your home game. Free, no accounts, no real money.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  // The on-screen keyboard shrinks the page instead of covering the bet box.
  interactiveWidget: "resizes-content",
  themeColor: "#0c0d0c",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // PREFS_SCRIPT sets data-* preferences on <html> before React hydrates; that's expected.
    <html lang="en" className={`${ui.variable} ${serif.variable} h-full antialiased`} suppressHydrationWarning>
      <head>
        {/* First, before any bundle: shows errors on screen even if the app can't start. */}
        <script dangerouslySetInnerHTML={{ __html: ERROR_BANNER_SCRIPT }} />
        {/* The chosen felt, card back and deck colours, before the first paint. */}
        <script dangerouslySetInnerHTML={{ __html: PREFS_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
