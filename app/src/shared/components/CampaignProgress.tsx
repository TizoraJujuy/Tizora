import { campaignStatusLabels, type CampaignSummary } from "@/shared/lib/campaigns";
import { formatUsdMinor } from "@/shared/lib/usd";

export function CampaignProgress({ campaign }: { campaign: CampaignSummary }) {
  const credited = BigInt(campaign.creditedMinor);
  const goal = BigInt(campaign.goalMinor);
  const percent = Math.min(100, Number((credited * BigInt(100)) / goal));

  return (
    <div className="mt-5 space-y-2">
      <p className="text-sm font-medium">{campaignStatusLabels[campaign.status]}</p>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="text-muted-foreground">
          <strong className="text-foreground">{formatUsdMinor(credited)}</strong> de {formatUsdMinor(goal)}
        </p>
        <span aria-hidden="true">{percent}%</span>
      </div>
      <progress
        aria-label="Progreso de la campaña"
        value={percent}
        max={100}
        className="block h-2 w-full overflow-hidden rounded-full bg-secondary [&::-webkit-progress-bar]:bg-secondary [&::-webkit-progress-value]:bg-primary [&::-moz-progress-bar]:bg-primary"
      />
      {campaign.demo && <p className="text-sm text-muted-foreground">Campaña de demostración con aportes simulados.</p>}
    </div>
  );
}
