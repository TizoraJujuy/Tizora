import Image from "next/image";
import Link from "next/link";
import { ThemeToggle } from "@/shared/components/ThemeToggle";
import { AccountLinks } from "@/features/auth/AccountLinks";
import { WalletConnectButton } from "@/shared/components/WalletConnectButton";

const navLinks = [
  { href: "/#campanas", label: "Campañas" },
  { href: "/#como-funciona", label: "Cómo funciona" },
  { href: "/#transparencia", label: "Transparencia" },
  { href: "/sobre-nosotros", label: "Sobre nosotros" },
];

export function Navbar() {
  return (
    <header className="tizora-chrome border-b border-chrome-outline bg-header text-chrome">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-xl font-bold tracking-tight text-chrome">
          <Image src="/brand/tizora-symbol-light.png" alt="" width={40} height={40} className="size-9 object-contain sm:size-10" />
          Tizora
        </Link>
        <nav aria-label="Navegación principal" className="flex flex-wrap gap-x-0 sm:gap-x-3">
          {navLinks.map(({ href, label }) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-field px-2 text-xs font-semibold chrome-control text-chrome sm:px-3 sm:text-sm">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <div className="chrome-wallet min-w-0">
            <WalletConnectButton />
          </div>
          <AccountLinks />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
