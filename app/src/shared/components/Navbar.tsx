import Image from "next/image";
import Link from "next/link";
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
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-x-6 px-4 py-2 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-xl font-bold tracking-tight text-primary">
          <Image src="/brand/tizora-symbol.png" alt="" width={40} height={40} className="size-9 object-contain sm:size-10" />
          Tizora
        </Link>
        <nav aria-label="Navegación principal" className="flex flex-wrap gap-x-0 sm:gap-x-3">
          {navLinks.map(({ href, label }) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center rounded-field px-2 text-xs font-semibold text-secondary hover:bg-muted sm:px-3 sm:text-sm">
              {label}
            </Link>
          ))}
        </nav>
        <div className="flex flex-wrap items-center gap-2">
          <AccountLinks />
          <WalletConnectButton />
        </div>
      </div>
    </header>
  );
}
