import type { Metadata } from "next";
import { Inter } from "next/font/google";
import Link from "next/link";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

export const metadata: Metadata = {
  title: "TalentDash - Compensation Intelligence Engine",
  description: "Explore structured, comparable, decision-ready career and salary data served at internet scale.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} font-sans bg-[#F7F7F7] text-[#222222] antialiased min-h-screen flex flex-col`}>
        {/* Navigation Bar */}
        <header className="sticky top-0 z-50 w-full border-b border-[#EBEBEB] bg-white/90 backdrop-blur-md">
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
            <div className="flex items-center gap-8">
              {/* Logo */}
              <Link href="/" className="flex items-center gap-2 group">
                <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#FF5A5F] text-white font-bold text-lg shadow-sm group-hover:opacity-90 transition-opacity">
                  T
                </div>
                <span className="text-xl font-bold tracking-tight text-[#222222]">
                  Talent<span className="text-[#FF5A5F]">Dash</span>
                </span>
              </Link>

              {/* Desktop Nav Links */}
              <nav className="hidden sm:flex items-center gap-6">
                <Link href="/salaries" className="text-sm font-semibold text-[#484848] hover:text-[#222222] transition-colors border-b-2 border-transparent hover:border-[#FF5A5F] py-1">
                  Salaries
                </Link>
                <Link href="/compare" className="text-sm font-semibold text-[#484848] hover:text-[#222222] transition-colors border-b-2 border-transparent hover:border-[#FF5A5F] py-1">
                  Compare
                </Link>
                <Link href="/ingest-api" className="text-sm font-semibold text-[#484848] hover:text-[#222222] transition-colors border-b-2 border-transparent hover:border-[#FF5A5F] py-1">
                  Ingest API
                </Link>
              </nav>
            </div>

            {/* CTA Buttons */}
            <div className="flex items-center gap-4">
              <span className="hidden sm:inline-flex items-center rounded-full bg-[#008A05]/10 px-2.5 py-0.5 text-xs font-semibold text-[#008A05]">
                ● Live Data
              </span>
              <Link 
                href="/compare" 
                className="rounded-full bg-white border border-[#EBEBEB] px-4 py-2 text-sm font-semibold text-[#222222] hover:bg-[#F2F2F2] transition-colors shadow-sm"
              >
                Quick Compare
              </Link>
            </div>
          </div>
        </header>

        {/* Page Main Content */}
        <main className="flex-1">
          {children}
        </main>

        {/* Footer */}
        <footer className="border-t border-[#EBEBEB] bg-white py-8">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col md:flex-row items-center justify-between gap-4">
            <p className="text-xs text-[#717171]">
              © {new Date().getFullYear()} TalentDash. All rights reserved.
            </p>
            <div className="flex gap-6">
              <Link href="/salaries" className="text-xs text-[#717171] hover:text-[#222222]">Salaries</Link>
              <Link href="/compare" className="text-xs text-[#717171] hover:text-[#222222]">Compare</Link>
              <Link href="/ingest-api" className="text-xs text-[#717171] hover:text-[#222222]">Ingest API</Link>
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
