import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import { ServiceWorkerRegister } from "@/components/ServiceWorkerRegister";
import "./globals.css";

const siteDescription =
  "O público escolhe, o músico toca e a música aproxima. No show, a plateia acessa o repertório por QR Code, faz pedidos de música e envia gorjetas via Pix.";

export const metadata: Metadata = {
  metadataBase: undefined,
  title: {
    default: "NaruD Show — o público escolhe, o músico toca",
    template: "%s | NaruD Show",
  },
  description: siteDescription,
  applicationName: "NaruD Show",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "NaruD Show",
    statusBarStyle: "black-translucent",
  },
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  openGraph: {
    title: "NaruD Show — o público escolhe, o músico toca",
    description: siteDescription,
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#07070d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="pt-BR">
      <body className="min-h-dvh bg-ink-950 font-sans text-slate-100 antialiased selection:bg-brand-400/30 selection:text-white">
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}
