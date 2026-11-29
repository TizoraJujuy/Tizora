import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { AuthProvider } from "@/features/auth/AuthProvider";
import { WalletProvider } from "@/shared/providers/WalletProvider";
import { Navbar } from "@/shared/components/Navbar";
import "./globals.css";

const programId = process.env.NEXT_PUBLIC_TIZORA_PROGRAM_ID || "E2jfDjosk1FqatTprQU13Soj3yT5yfEXqS28g22mNmGo";

const initializeTheme = `(() => {
  try {
    if (localStorage.getItem("tizora-theme") === "dark") {
      document.documentElement.dataset.theme = "dark";
    }
  } catch {}
})();`;

export const maxDuration = 120;

export const metadata: Metadata = {
  icons: { icon: "/brand/favicon.png" },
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
    <html lang="es-AR" data-theme="light" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: initializeTheme }} />
      </head>
      <body
        className="flex min-h-dvh flex-col bg-background font-sans text-foreground antialiased"
      >
        <AuthProvider>
        <WalletProvider>
          <a href="#contenido" className="action action-primary sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50">
            Ir al contenido
          </a>
          <Navbar />
          <main id="contenido" tabIndex={-1} className="mx-auto w-full max-w-[1200px] flex-1 px-4 py-5 sm:px-8 sm:py-8">
            {children}
          </main>
          <footer className="tizora-chrome border-t border-chrome-outline bg-footer text-chrome">
            <div className="mx-auto flex max-w-[1200px] flex-col gap-6 px-4 py-8 text-sm text-chrome-muted sm:flex-row sm:items-center sm:justify-between sm:px-8">
              <div>
                <Link href="/" className="mb-2 inline-flex min-h-11 items-center gap-2 font-semibold text-chrome">
                  <Image src="/brand/tizora-symbol-light.png" alt="" width={32} height={32} className="size-8 object-contain" />
                  Tizora
                </Link>
                <p className="mt-0.5">
                  Aportes y comprobantes simulados. Rendiciones verificables en Solana Devnet.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4">
                <a
                  href={`https://explorer.solana.com/address/${encodeURIComponent(programId)}?cluster=devnet`}
                  target="_blank"
                  rel="noreferrer"
                  className="font-medium text-chrome hover:underline"
                >
                  Programa en Explorer (Devnet)
                </a>
                <Link href="/#como-funciona" className="hover:text-chrome hover:underline">
                  Flujo de transparencia
                </Link>
              </div>
            </div>
          </footer>
        </WalletProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
