import Link from "next/link";
import {
  ArrowRight,
  Blocks,
  Code2,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { WalletButton } from "@/features/auth";
import { Card } from "@/shared/components/ui/Card";
import { APP_NAME } from "@/shared/lib/constants";

const highlights = [
  {
    icon: Wallet,
    title: "Wallet Adapter sin Hydration Errors",
    description:
      "WalletMultiButton con dynamic import (ssr: false) y auto-detección de Phantom y Solflare en Devnet.",
  },
  {
    icon: Blocks,
    title: "Arquitectura por Features",
    description:
      "Separación clara entre features/ y shared/ para escalar rápido en hackathons sin mezclar lógica.",
  },
  {
    icon: ShieldCheck,
    title: "Formularios con RHF + Zod",
    description:
      "Validación en tiempo real en español, estados de carga on-chain y notificaciones con Sonner.",
  },
  {
    icon: Code2,
    title: "Anchor + TanStack Query",
    description:
      "Hook useProgram listo para conectar tu IDL y queries cacheadas para balance e historial.",
  },
];

export default function HomePage() {
  return (
    <div className="space-y-12 py-4">
      <section className="flex flex-col items-center text-center">
        <span className="mb-4 rounded-full border border-border bg-secondary px-3 py-1 text-xs font-medium text-muted-foreground">
          Next.js 15 • TypeScript • Tailwind CSS • Solana Devnet
        </span>

        <h1 className="max-w-3xl text-3xl font-bold tracking-tight text-foreground sm:text-5xl">
          {APP_NAME}
        </h1>

        <p className="mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          Plantilla base lista para construir y desplegar tu dApp en Solana en
          tiempo récord. Conectá tu wallet, integrá tu IDL de Anchor y
          desplegá en Vercel.
        </p>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <WalletButton />
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            Ir al Dashboard
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="grid gap-6 sm:grid-cols-2">
        {highlights.map(({ icon: Icon, title, description }) => (
          <Card key={title}>
            <div className="flex items-start gap-4">
              <div className="rounded-lg bg-primary/10 p-2.5 text-primary">
                <Icon className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-semibold text-foreground">
                  {title}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {description}
                </p>
              </div>
            </div>
          </Card>
        ))}
      </section>
    </div>
  );
}
