import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import { WalletProvider } from "@/shared/providers/WalletProvider";
import { Navbar } from "@/shared/components/Navbar";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const maxDuration = 120;

export const metadata: Metadata = {
  title: "Tizora | Doná a una escuela, seguí el impacto",
  description:
    "Conectamos donantes con escuelas rurales de Jujuy. Aportes simples sin wallet y rendiciones verificables con SHA-256 en Solana Devnet.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" data-scroll-behavior="smooth">
      <body
        className={`${geistSans.variable} ${geistMono.variable} flex min-h-screen flex-col bg-background text-foreground antialiased`}
      >
        <WalletProvider>
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
            {children}
          </main>
          <footer className="border-t border-border/60 bg-muted/30">
            <div className="mx-auto flex max-w-6xl flex-col gap-3 px-4 py-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div>
                <p className="font-semibold text-foreground">
                  Tizora · MVP de Hackathon (Jujuy)
                </p>
                <p className="mt-0.5">
                  Aportes fiat y comprobantes simulados. Huellas SHA-256 y verificación reales sobre Solana Devnet.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href="https://explorer.solana.com/address/E2jfDjosk1FqatTprQU13Soj3yT5yfEXqS28g22mNmGo?cluster=devnet"
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-primary hover:underline"
                >
                  Programa en Explorer (Devnet)
                </a>
                <Link href="/#como-funciona" className="hover:text-foreground hover:underline">
                  Flujo de transparencia
                </Link>
                <Link href="/sobre-nosotros" className="hover:text-foreground hover:underline">
                  Sobre nosotros
                </Link>
              </div>
            </div>
          </footer>
        </WalletProvider>
      </body>
    </html>
  );
}
