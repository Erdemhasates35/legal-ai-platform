import type { Metadata } from "next";
import { Analytics } from '@vercel/analytics/next';
import { SpeedInsights } from '@vercel/speed-insights/next';
import "./globals.css";

export const metadata: Metadata = {
  title: "Legal AI Platform | Türk Hukuku + AİHM",
  description: "Kaynak-doğrulamalı hukuk araştırma ve doğrulama platformu – Yargıtay, Danıştay, AYM ve AİHM kaynakları. E-posta/parola girişi, yönetici onayı ve Free/Pro++ katmanlar."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="tr" className="dark">
      <body className="min-h-screen antialiased">
        {children}
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
