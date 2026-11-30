import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "SHOPIA SAKHI | Votre boutique en ligne au Maroc",
  description: "Découvrez SHOPIA SAKHI : une sélection de produits, des prix attractifs et une commande simple avec paiement à la livraison au Maroc.",
  verification: {
    google: "ee-0pb-GN8d7IF1q51c48OrVWwRY8yfH2MQjSYA-S80",
  },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="fr"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
