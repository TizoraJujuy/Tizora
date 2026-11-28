import Link from "next/link";
import { notFound } from "next/navigation";
import { DonationForm } from "@/features/donations/DonationForm";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { Card } from "@/shared/components/ui/Card";
import { campaignStatusLabels, getCampaign } from "@/shared/lib/campaigns";

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeZone: "America/Argentina/Jujuy",
});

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
      <Card title="Línea de tiempo">
        {campaign.timeline.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay novedades.</p>
        ) : (
          <ol className="space-y-4 border-s border-border ps-4">
            {campaign.timeline.map(({ type, at }) => (
              <li key={`${type}-${at}`}>
                <p className="font-medium">{type === "OPENED" ? "Apertura de la campaña" : campaignStatusLabels[type]}</p>
                <time dateTime={at} className="text-sm text-muted-foreground">
                  {dateFormatter.format(new Date(at))}
                </time>
              </li>
            ))}
          </ol>
        )}
      </Card>
    </article>
  );
}
