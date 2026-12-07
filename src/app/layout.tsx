import type { Metadata, Viewport } from "next";
import { Mukta, Noto_Nastaliq_Urdu } from "next/font/google";
import { ThemeInit } from "@/components/ui/ThemeInit";
import "./globals.css";

// DESIGN 3.1–3.2: Mukta for Latin + Devanagari, Nastaliq for Urdu.
// Only weights 400, 600, 800. Text shows in the system font first (swap).
const mukta = Mukta({
  variable: "--font-mukta",
  subsets: ["latin", "devanagari"],
  weight: ["400", "600", "800"],
  display: "swap",
});

// Not preloaded: the browser downloads it only when Urdu text uses it.
const nastaliq = Noto_Nastaliq_Urdu({
  variable: "--font-nastaliq",
  subsets: ["arabic"],
  weight: ["400", "600"],
  display: "swap",
  preload: false,
});

export const metadata: Metadata = {
  title: "Doctor QR",
  description: "Book a visit and see your turn time.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#f9f8f6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: lang/dir/data-theme are changed on the client
    <html lang="en" dir="ltr" className={`${mukta.variable} ${nastaliq.variable}`} suppressHydrationWarning>
      {/* suppressHydrationWarning: browser extensions (e.g. Grammarly) add attributes to <body> */}
      <body className="min-h-dvh text-body" suppressHydrationWarning>
        <ThemeInit />
        {children}
      </body>
    </html>
  );
}
