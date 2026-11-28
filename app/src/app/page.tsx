import Link from "next/link";
import { CampaignLoadError } from "@/shared/components/CampaignLoadError";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { Card } from "@/shared/components/ui/Card";
import { listCampaigns } from "@/shared/lib/campaigns";

export default async function HomePage() {
  const campaigns = await listCampaigns().catch(() => null);
  if (campaigns === null) return <CampaignLoadError />;

  return (
    <div className="space-y-8 py-4">
      <div>
        <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">Campañas de Tizora</h1>
        <p className="mt-3 text-muted-foreground">
          Conocé las campañas para escuelas y seguí el progreso de cada una.
        </p>
      </div>
      {campaigns.length === 0 ? (
        <p className="text-muted-foreground">Por ahora no hay campañas publicadas.</p>
      ) : (
        <ul className="grid gap-6 sm:grid-cols-2">
          {campaigns.map((campaign) => (
            <li key={campaign.id} className="min-w-0">
              <Card className="h-full wrap-anywhere">
                <p className="text-sm text-muted-foreground">{campaign.school.name} · {campaign.school.region}</p>
                <h2 className="mt-2 text-xl font-semibold">{campaign.title}</h2>
                <CampaignProgress campaign={campaign} />
                <Link
                  href={`/campaigns/${campaign.id}`}
                  aria-label={`Ver campaña: ${campaign.title}`}
                  className="mt-5 inline-flex min-h-11 items-center rounded-lg border border-border px-4 font-medium text-primary hover:bg-muted"
                >
                  Ver campaña
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
