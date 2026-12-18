import type { Metadata } from "next";
import { IBM_Plex_Mono, Manrope, Space_Grotesk } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-manrope",
  display: "swap",
});

const space = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-space",
  display: "swap",
});

const mono = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["400", "500"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Pixel Spec — Meta CAPI / GA4 event studio",
  description:
    "Build Meta Conversions API and GA4 Measurement Protocol payloads from an event catalog. Dry-run request preview — no live sends.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${manrope.variable} ${space.variable} ${mono.variable}`}>
      <body>
        <div className="page-shell">
          <header className="site-header">
            <Link className="brand" href="/">
              Pixel Spec
            </Link>
            <nav className="nav-links">
              <a href="/api/health">Health</a>
              <a href="/api/catalog">Catalog</a>
              <a href="https://github.com/darhaiderimam/pixel-spec">GitHub</a>
            </nav>
          </header>
          <main>{children}</main>
          <footer className="site-footer">
            <p>
              Pixel Spec · event contracts for marketing ops ·{" "}
              <a href="https://github.com/darhaiderimam">darhaiderimam</a> · MIT
            </p>
          </footer>
        </div>
      </body>
    </html>
  );
}
