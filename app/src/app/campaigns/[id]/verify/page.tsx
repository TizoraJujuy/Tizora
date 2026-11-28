import Link from "next/link";
import { notFound } from "next/navigation";
import { ReportVerifier } from "@/features/verification/ReportVerifier";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { getCampaign } from "@/shared/lib/campaigns";

export default async function VerifyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await getCampaign(id).catch(() => undefined);
  if (campaign === undefined) return <CampaignLoadError />;
  if (!campaign) notFound();

  return (
    <article className="max-w-3xl space-y-6">
      <Link href={`/campaigns/${campaign.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
        Volver a la campaña
      </Link>
      <div>
        <h1 className="text-3xl font-bold">Verificar rendición</h1>
        <p className="mt-2 text-muted-foreground">{campaign.title}</p>
      </div>
      <ReportVerifier campaignId={campaign.id} report={campaign.report} key={`${campaign.id}:${campaign.report?.version}`} />
    </article>
  );
}
