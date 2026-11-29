import Image from "next/image";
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
  Sparkles,
} from "lucide-react";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { campaignStatus, campaignStatusLabels, listCampaigns } from "@/shared/lib/campaigns";
import { formatUsdMinor } from "@/shared/lib/usd";

const landingLogos = [
  { theme: "light", src: "/brand/tizora-logo-transparent.png" },
  { theme: "dark", src: "/brand/tizora-logo-obsidian.png" },
];

const flowSteps = [
  {
    status: "OPEN",
    title: "Necesidad publicada",
    description:
      "Una escuela rural presenta un pedido concreto (libros, conectividad o materiales) con una meta neta verificable.",
    icon: School,
  },
  {
    status: "FUNDED",
    title: "Aporte sin billetera digital",
    description:
      "Revisá el aporte en USD, la comisión y el costo de procesamiento antes de confirmar el pago simulado.",
    icon: Coins,
  },
  {
    status: "PURCHASED",
    title: "Compra registrada",
    description:
      "La administración registra la adquisición de los insumos junto con la referencia del comprobante.",
    icon: Receipt,
  },
  {
    status: "DELIVERED",
    title: "Entrega confirmada",
    description:
      "La escuela autorizada confirma en la plataforma que recibió los materiales en conformidad.",
    icon: PackageCheck,
  },
  {
    status: "REPORTED",
    title: "Rendición en Solana",
    description:
      "Podés comprobar si el archivo de rendición coincide con el registro público en Solana Devnet.",
    icon: FileCheck2,
  },
];

export default async function HomePage({ searchParams }: {
  searchParams: Promise<{ q?: string | string[]; status?: string | string[] }>;
}) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim() : "";
  const status = campaignStatus.safeParse(params.status).data;
  const hasFilters = Boolean(q || status);

  const allCampaigns = listCampaigns().catch(() => null);
  const [campaigns, results] = await Promise.all([
    allCampaigns,
    hasFilters ? listCampaigns({ q, status }).catch(() => null) : allCampaigns,
  ]);

  const totalGoalMinor = campaigns?.reduce(
    (acc, c) => acc + BigInt(c.goalMinor),
    BigInt(0),
  );
  const totalCreditedMinor = campaigns?.reduce(
    (acc, c) => acc + BigInt(c.creditedMinor),
    BigInt(0),
  );

  return (
    <div className="space-y-12 pb-6 sm:space-y-16">
      <section className="grid items-center gap-4 rounded-panel bg-muted px-5 py-7 sm:gap-8 sm:py-9 sm:px-10 md:grid-cols-[1.3fr_1fr] lg:px-14 lg:py-12">
        <div className="space-y-5">
          <p className="font-semibold text-secondary">Doná a una escuela, seguí el impacto.</p>
          <h1 className="max-w-2xl text-balance text-3xl leading-tight font-bold tracking-tight sm:text-5xl lg:text-6xl">
            Pequeñas donaciones, grandes cambios.
          </h1>
          <p className="max-w-md text-base leading-relaxed text-muted-foreground sm:text-lg">
            Ayudá a escuelas rurales y descubrí el impacto de tu contribución.
          </p>
          <div className="flex flex-wrap gap-3">
            <a href="#campanas" className="action action-primary">
              Quiero ayudar
              <ArrowRight aria-hidden="true" className="size-4" />
            </a>
            <a href="#como-funciona" className="action action-secondary hidden sm:inline-flex">Cómo funciona</a>
          </div>
        </div>
        {landingLogos.map(({ theme, src }) => (
          <Image
            key={theme}
            src={src}
            alt="Tizora"
            width={1254}
            height={1254}
            sizes="(min-width: 768px) 320px, (min-width: 640px) 208px, 160px"
            className="mx-auto h-auto w-40 max-w-full object-contain sm:w-52 md:w-80"
            data-landing-logo={theme}
            priority={theme === "light"}
            loading={theme === "dark" ? "eager" : undefined}
          />
        ))}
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
          {totalCreditedMinor !== undefined && totalGoalMinor !== undefined && campaigns && campaigns.length > 0 && (
            <p className="rounded-field bg-muted px-4 py-2 text-sm text-muted-foreground tabular-nums">
              <strong className="text-primary">{formatUsdMinor(totalCreditedMinor)}</strong> de {formatUsdMinor(totalGoalMinor)} acreditados
              {campaigns.every((campaign) => campaign.demo) ? " en la demo" : ""}
            </p>
          )}
        </div>

        {campaigns && campaigns.length > 0 && campaigns.every((campaign) => campaign.status !== "OPEN") && (
          <Link href="/mi-cuenta" className="action action-secondary">Anotarme en la lista de espera</Link>
        )}
        <form action="/#campanas" method="get" className="flex flex-wrap items-end gap-3">
          <label className="w-full text-sm font-medium sm:min-w-52 sm:flex-1">
            Buscar campañas
            <input
              type="search"
              name="q"
              defaultValue={q}
              placeholder="Título, descripción o escuela"
              className="control mt-1 block w-full"
            />
          </label>
          <label className="w-full text-sm font-medium sm:w-52">
            Estado de la campaña
            <select name="status" defaultValue={status ?? ""} className="control mt-1 block w-full">
              <option value="">Todos los estados</option>
              {campaignStatus.options.map((value) => (
                <option key={value} value={value}>{campaignStatusLabels[value]}</option>
              ))}
            </select>
          </label>
          <Button type="submit">Buscar</Button>
          {hasFilters && (
            <Button type="submit" form="clear-campaign-filters" variant="outline">Limpiar filtros</Button>
          )}
        </form>
        {hasFilters && <form id="clear-campaign-filters" action="/#campanas" method="get" />}
        {results === null ? (
          <CampaignLoadError embedded />
        ) : results.length === 0 ? (
          <Card>
            <p className="text-muted-foreground" role="status">
              {hasFilters ? "No hay campañas que coincidan con la búsqueda." : "Por ahora no hay campañas publicadas."}
            </p>
          </Card>
        ) : (
          <ul className={results.length > 1 ? "grid gap-6 sm:grid-cols-2" : undefined}>
            {results.map((campaign) => (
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
                      className="action action-primary"
                    >
                      Ver campaña
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                    <Link
                      href={`/campaigns/${campaign.id}/verify`}
                      className="action action-secondary"
                    >
                      Verificar rendición
                    </Link>
                    {campaign.demo && (
                      <Link
                        href={`/campaigns/${campaign.id}/operations`}
                        className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-primary hover:underline"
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
            Cómo funciona
          </h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Elegí una necesidad concreta y seguí el aporte hasta la rendición.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {flowSteps.map(({ status, title, description, icon: Icon }) => (
            <Card key={status} className="flex flex-col justify-between">
              <div>
                <div className="inline-flex rounded-field bg-muted p-2.5 text-secondary">
                  <Icon aria-hidden="true" className="size-5" />
                </div>
                <h3 className="mt-3 text-base font-semibold">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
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
                Reglas de negocio, roles (ADMIN / SCHOOL) y máquina de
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
                Los comprobantes de compra (DEMO-001) y datos escolares son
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
