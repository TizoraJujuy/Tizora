import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Coins,
  FileCheck2,
  PackageCheck,
  Receipt,
  School,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { Card } from "@/shared/components/ui/Card";
import { listCampaigns } from "@/shared/lib/campaigns";
import { shortenAddress } from "@/shared/lib/constants";
import { formatUsdMinor } from "@/shared/lib/usd";

const PROGRAM_ID =
  process.env.NEXT_PUBLIC_TIZORA_PROGRAM_ID ||
  "E2jfDjosk1FqatTprQU13Soj3yT5yfEXqS28g22mNmGo";

const flowSteps = [
  {
    step: "01",
    status: "OPEN",
    title: "Necesidad publicada",
    description:
      "Una escuela rural presenta un pedido concreto (libros, conectividad o materiales) con una meta neta verificable.",
    icon: School,
  },
  {
    step: "02",
    status: "FUNDED",
    title: "Aporte sin wallet",
    description:
      "Colaborás en moneda local con cotización y desglose transparente (neto a la escuela, comisión y costo) antes de confirmar.",
    icon: Coins,
  },
  {
    step: "03",
    status: "PURCHASED",
    title: "Compra registrada",
    description:
      "La administración registra la adquisición de los insumos junto con la referencia del comprobante.",
    icon: Receipt,
  },
  {
    step: "04",
    status: "DELIVERED",
    title: "Entrega confirmada",
    description:
      "La escuela autorizada confirma en la plataforma que recibió los materiales en conformidad.",
    icon: PackageCheck,
  },
  {
    step: "05",
    status: "REPORTED",
    title: "Rendición en Solana",
    description:
      "Se emite el JSON público, se calcula su SHA-256 y se registra la huella inmutable en Solana Devnet.",
    icon: FileCheck2,
  },
];

export default async function HomePage() {
  const campaigns = await listCampaigns().catch(() => null);
  if (campaigns === null) return <CampaignLoadError />;

  const totalGoalMinor = campaigns.reduce(
    (acc, c) => acc + BigInt(c.goalMinor),
    BigInt(0),
  );
  const totalCreditedMinor = campaigns.reduce(
    (acc, c) => acc + BigInt(c.creditedMinor),
    BigInt(0),
  );

  return (
    <div className="space-y-16 py-4">
      {/* Hero */}
      <section className="grid gap-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-7">
          <div className="inline-flex flex-wrap items-center gap-2 rounded-full border border-border/60 bg-muted/60 px-3 py-1 text-xs font-medium text-muted-foreground">
            <Sparkles className="h-3.5 w-3.5 text-primary" />
            <span>MVP Hackathon · Jujuy · Solana Devnet</span>
          </div>
          <h1 className="text-4xl font-bold tracking-tight text-foreground sm:text-5xl">
            Doná a una escuela, seguí el impacto.
          </h1>
          <p className="max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
            Conectamos donantes con escuelas rurales que necesitan recursos
            concretos. Aportás sin gestionar criptomonedas y cualquier persona
            puede auditar la rendición final comparando su{" "}
            <span className="font-medium text-foreground">SHA-256</span> contra
            el registro en{" "}
            <span className="font-medium text-foreground">Solana Devnet</span>.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <a
              href="#campanas"
              className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-primary px-5 py-2.5 text-sm font-medium text-primary-foreground transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-primary/90 active:scale-[0.98]"
            >
              Ver campañas
              <ArrowRight className="h-4 w-4" />
            </a>
            <a
              href="#como-funciona"
              className="inline-flex min-h-11 items-center rounded-lg border border-border/70 px-5 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
            >
              Cómo funciona
            </a>
          </div>
        </div>

        {/* Panel resumen */}
        <div className="lg:col-span-5">
          <Card className="space-y-4 bg-muted/35">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Estado del MVP
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
                <ShieldCheck className="h-3.5 w-3.5" />
                Devnet activo
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-lg border border-border/50 bg-background/80 p-3.5">
                <p className="text-xs text-muted-foreground">Campañas</p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {campaigns.length}
                </p>
              </div>
              <div className="rounded-lg border border-border/50 bg-background/80 p-3.5">
                <p className="text-xs text-muted-foreground">
                  Acreditado (demo)
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums">
                  {formatUsdMinor(totalCreditedMinor)}
                </p>
                <p className="text-xs text-muted-foreground tabular-nums">
                  de {formatUsdMinor(totalGoalMinor)}
                </p>
              </div>
            </div>

            <div className="rounded-lg border border-border/50 bg-background/80 p-3.5 text-xs">
              <p className="text-muted-foreground">Programa Anchor en Devnet</p>
              <a
                href={`https://explorer.solana.com/address/${PROGRAM_ID}?cluster=devnet`}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 font-mono font-medium text-primary hover:underline"
              >
                {shortenAddress(PROGRAM_ID, 6)}
                <ArrowRight className="h-3 w-3" />
              </a>
            </div>
          </Card>
        </div>
      </section>

      {/* Campañas activas */}
      <section id="campanas" className="space-y-6 scroll-mt-20">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
              Campañas disponibles
            </h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Elegí una campaña para aportar, seguir su línea de tiempo o
              verificar la rendición publicada.
            </p>
          </div>
          <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
            {campaigns.length}{" "}
            {campaigns.length === 1 ? "campaña" : "campañas"}
          </span>
        </div>

        {campaigns.length === 0 ? (
          <Card>
            <p className="text-muted-foreground">
              Por ahora no hay campañas publicadas.
            </p>
          </Card>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2">
            {campaigns.map((campaign) => (
              <li key={campaign.id} className="min-w-0">
                <Card className="flex h-full flex-col justify-between wrap-anywhere">
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm text-muted-foreground">
                        {campaign.school.name} · {campaign.school.region}
                      </p>
                      <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground">
                        <BadgeCheck className="h-3.5 w-3.5 text-primary" />
                        Escuela verificada
                      </span>
                    </div>
                    <h3 className="mt-2 text-xl font-semibold">
                      {campaign.title}
                    </h3>
                    <CampaignProgress campaign={campaign} />
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border/50 pt-4">
                    <Link
                      href={`/campaigns/${campaign.id}`}
                      aria-label={`Ver campaña: ${campaign.title}`}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-medium text-primary-foreground transition-[transform,background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-primary/90 active:scale-[0.97]"
                    >
                      Ver campaña
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/campaigns/${campaign.id}/verify`}
                      className="inline-flex min-h-10 items-center rounded-lg border border-border/70 px-3.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                    >
                      Verificar rendición
                    </Link>
                    {campaign.demo && (
                      <Link
                        href={`/campaigns/${campaign.id}/operations`}
                        className="inline-flex min-h-10 items-center px-2 text-sm font-medium text-primary hover:underline"
                      >
                        Operaciones demo
                      </Link>
                    )}
                  </div>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Flujo de 5 etapas */}
      <section id="como-funciona" className="space-y-6 scroll-mt-20">
        <div>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            Cómo funciona la trazabilidad
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Cada campaña atraviesa cinco estados auditables desde la apertura
            hasta la publicación de su huella en Solana.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {flowSteps.map(({ step, status, title, description, icon: Icon }) => (
            <Card key={status} className="flex flex-col justify-between p-5">
              <div>
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-primary">
                    {step} · {status}
                  </span>
                  <Icon className="h-4 w-4 text-muted-foreground" />
                </div>
                <h3 className="mt-3 text-base font-semibold">{title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
                  {description}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Transparencia y alcance del MVP */}
      <section id="transparencia" className="grid gap-6 scroll-mt-20 md:grid-cols-2">
        <Card
          title="Qué es real en este MVP"
          description="Persistencia e integridad verificable sin confianza ciega."
        >
          <ul className="space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>
                Reglas de negocio, roles (`ADMIN` / `SCHOOL`) y máquina de
                estados en Spring Boot + PostgreSQL.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>
                Generación de rendición JSON inmutable y cálculo exacto de
                huella SHA-256 en navegador y servidor.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
              <span>
                Publicación y verificación pública on-chain mediante el programa
                Anchor en Solana Devnet.
              </span>
            </li>
          </ul>
        </Card>

        <Card
          title="Qué está simulado en la demo"
          description="Alcance acotado para validar el flujo completo sin dinero real."
        >
          <ul className="space-y-2.5 text-sm text-muted-foreground">
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Los aportes fiat, la cotización y el desglose de costos llevan
                la etiqueta <strong className="text-foreground">SIMULACIÓN</strong>{" "}
                y no procesan tarjetas ni transferencias reales.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                Los comprobantes de compra (`DEMO-001`) y datos escolares son
                sintéticos, sin exponer datos personales de menores.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              <span>
                La cadena prueba integridad del archivo y firma autorizada, no
                autenticidad física de una factura.
              </span>
            </li>
          </ul>
        </Card>
      </section>
    </div>
  );
}
