"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpenCheck, Coins, Compass, ShieldCheck, Users } from "lucide-react";
import { WalletConnectButton } from "@/shared/components/WalletConnectButton";
import { APP_NAME, SOLANA_NETWORK } from "@/shared/lib/constants";

const navLinks = [
  { href: "/", label: "Campañas", icon: Compass },
  { href: "/#como-funciona", label: "Cómo funciona", icon: BookOpenCheck },
  { href: "/#transparencia", label: "Verificación Devnet", icon: ShieldCheck },
  { href: "/sobre-nosotros", label: "Sobre nosotros", icon: Users },
];

export function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-6">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-bold text-foreground"
          >
            <Coins className="h-5 w-5 text-primary" />
            <span>{APP_NAME}</span>
            <span className="rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-muted-foreground">
              {SOLANA_NETWORK}
            </span>
          </Link>

          <nav className="hidden items-center gap-1 sm:flex">
            {navLinks.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors duration-150 ease-out active:scale-[0.98] ${
                    active
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-muted hover:text-foreground"
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
        </div>

        <WalletConnectButton />
      </div>

      {/* Navegación móvil */}
      <nav className="flex items-center justify-around border-t border-border px-2 py-2 sm:hidden">
        {navLinks.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium ${
                active
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
