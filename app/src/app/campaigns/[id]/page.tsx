import Link from "next/link";
import { ArrowLeft, ArrowRight, BadgeCheck, ClipboardCheck, ShieldCheck } from "lucide-react";
import { notFound } from "next/navigation";
import { CampaignDonorRanking } from "@/features/donations/CampaignDonorRanking";
import { DonationForm } from "@/features/donations/DonationForm";
import { StoryContent, StoryPhoto } from "@/features/stories/StoryContent";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { CampaignTimeline } from "@/shared/components/CampaignTimeline";
import { Card } from "@/shared/components/ui/Card";
import { getCampaign } from "@/shared/lib/campaigns";
import { publicStoryImageUrl } from "@/shared/lib/stories";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await getCampaign(id).catch(() => undefined);
  if (campaign === undefined) return <CampaignLoadError />;
  if (campaign === null) notFound();
  const story = campaign.templateKey === "STORY";
  const banner = story ? campaign.images?.find((image) => image.slot === "BANNER") : undefined;

  return (
    <article className="mx-auto max-w-4xl space-y-6 wrap-anywhere">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-primary hover:underline"
      >
        <ArrowLeft className="h-4 w-4" />
        Volver a campañas
      </Link>

      {banner && <StoryPhoto image={banner} src={publicStoryImageUrl(banner)} />}
      <Card>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm text-muted-foreground">
            {campaign.school.name} · {campaign.school.region}
          </p>
          <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
            <BadgeCheck className="h-3.5 w-3.5 text-primary" />
            Escuela verificada (Demo)
          </span>
        </div>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{campaign.title}</h1>
        <p className="mt-3 whitespace-pre-line text-muted-foreground">{story ? campaign.summary : campaign.description}</p>
        <CampaignProgress campaign={campaign} />
      </Card>
      {story && <StoryContent story={{
        description: campaign.description, expectedImpact: campaign.expectedImpact ?? null,
        closingMessage: campaign.closingMessage ?? null, goalMinor: campaign.goalMinor,
        resources: campaign.resources ?? [], images: campaign.images ?? [],
      }} />}

      {campaign.demo && (
        <DonationForm
          key={campaign.id}
          campaignId={campaign.id}
          open={campaign.status === "OPEN" && BigInt(campaign.creditedMinor) < BigInt(campaign.goalMinor)}
          remainingMinor={String(BigInt(campaign.goalMinor) - BigInt(campaign.creditedMinor))}
        />
      )}

      <CampaignTimeline timeline={campaign.timeline} />

      <CampaignDonorRanking ranking={campaign.donorRanking ?? []} />

      <div className="grid gap-4 sm:grid-cols-2">
        <Card className="flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-primary">
              <ShieldCheck className="h-5 w-5" />
              <h2 className="text-base font-semibold text-foreground">
                Verificación pública on-chain
              </h2>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              Descargá el archivo de rendición, calculá su huella SHA-256 y comparala contra el registro en Solana Devnet.
            </p>
          </div>
          <Link
            href={`/campaigns/${campaign.id}/verify`}
            className="mt-4 action action-secondary w-fit"
          >
            Verificar rendición
            <ArrowRight className="h-4 w-4" />
          </Link>
        </Card>

        {campaign.demo && (
          <Card className="flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 text-primary">
                <ClipboardCheck className="h-5 w-5" />
                <h2 className="text-base font-semibold text-foreground">
                  Operaciones de la demo
                </h2>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                Registrá la compra como Administración (ADMIN), confirmá la entrega como Escuela (SCHOOL) y generá la rendición.
              </p>
            </div>
            <Link
              href={`/campaigns/${campaign.id}/operations`}
              className="mt-4 action action-secondary w-fit"
            >
              Ir a operaciones
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Card>
        )}
      </div>
    </article>
  );
}
