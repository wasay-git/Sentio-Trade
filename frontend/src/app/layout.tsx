import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Sentio Trade | Cross-Asset Intelligence & Confluence Engine",
  description:
    "Never miss your setup again. Real-time multi-condition alerts combining price, volume, technicals, and news sentiment across stocks, crypto, forex, and commodities.",
};

import { Suspense } from "react";
import { TabNavigationIndicator } from "@/components/common/TabNavigationIndicator";

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${jakarta.variable} ${jetbrains.variable}`}>
      <body className="antialiased">
        <Suspense fallback={null}>
          <TabNavigationIndicator />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
