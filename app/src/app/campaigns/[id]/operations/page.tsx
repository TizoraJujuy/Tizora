import Link from "next/link";
import { notFound } from "next/navigation";
import { OperationsForm } from "@/features/operations/OperationsForm";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { getCampaign } from "@/shared/lib/campaigns";

export default async function OperationsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const campaign = await getCampaign(id).catch(() => undefined);
  if (campaign === undefined) return <CampaignLoadError />;
  if (!campaign?.demo) notFound();

  return (
    <article className="max-w-3xl space-y-6">
      <Link href={`/campaigns/${campaign.id}`} className="inline-flex min-h-11 items-center text-sm font-medium text-primary hover:underline">
        Volver a la campaña
      </Link>
      <div>
        <h1 className="text-3xl font-bold">Operaciones de la demo</h1>
        <p className="mt-2 text-muted-foreground">{campaign.title}</p>
      </div>
      <OperationsForm key={campaign.id} initialCampaign={campaign} />
    </article>
  );
}
