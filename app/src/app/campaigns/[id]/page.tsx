import Link from "next/link";
import { notFound } from "next/navigation";
import { DonationForm } from "@/features/donations/DonationForm";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { CampaignTimeline } from "@/shared/components/CampaignTimeline";
import { Card } from "@/shared/components/ui/Card";
import { getCampaign } from "@/shared/lib/campaigns";

export default async function CampaignPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await getCampaign(id).catch(() => undefined);
  if (campaign === undefined) return <CampaignLoadError />;
  if (campaign === null) notFound();

  return (
    <article className="max-w-3xl space-y-6 wrap-anywhere">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
        Volver a campañas
      </Link>
      <Card>
        <p className="text-sm text-muted-foreground">{campaign.school.name} · {campaign.school.region}</p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight sm:text-4xl">{campaign.title}</h1>
        <p className="mt-3 whitespace-pre-line text-muted-foreground">{campaign.description}</p>
        <CampaignProgress campaign={campaign} />
      </Card>
      {campaign.demo && (
        <DonationForm
          key={campaign.id}
          campaignId={campaign.id}
          open={campaign.status === "OPEN" && BigInt(campaign.creditedMinor) < BigInt(campaign.goalMinor)}
          remainingMinor={String(BigInt(campaign.goalMinor) - BigInt(campaign.creditedMinor))}
        />
      )}
      <CampaignTimeline timeline={campaign.timeline} />
      <div className="flex flex-wrap gap-4 text-sm font-medium text-primary">
        <Link href={`/campaigns/${campaign.id}/verify`} className="hover:underline">
          Verificar rendición
        </Link>
        {campaign.demo && (
          <Link href={`/campaigns/${campaign.id}/operations`} className="hover:underline">
            Operaciones de la demo
          </Link>
        )}
      </div>
    </article>
  );
}
