import { campaignStatusLabels, type CampaignSummary } from "@/shared/lib/campaigns";
import { formatUsdMinor } from "@/shared/lib/usd";

export function CampaignProgress({ campaign }: { campaign: CampaignSummary }) {
  const credited = BigInt(campaign.creditedMinor);
  const goal = BigInt(campaign.goalMinor);
  const percent = Math.min(100, Number((credited * BigInt(100)) / goal));

  return (
    <div className="mt-5 space-y-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium text-secondary-foreground">
          {campaignStatusLabels[campaign.status]}
        </span>
        {campaign.demo && (
          <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            SIMULACIÓN
          </span>
        )}
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
        <p className="text-muted-foreground tabular-nums">
          <strong className="text-foreground">{formatUsdMinor(credited)}</strong> de {formatUsdMinor(goal)}
        </p>
        <span aria-hidden="true" className="font-medium tabular-nums">{percent}%</span>
      </div>
      <div
        role="progressbar"
        aria-label="Progreso de la campaña"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2 w-full overflow-hidden rounded-full bg-secondary"
      >
        <div
          className="h-full rounded-full bg-primary transition-[width] duration-300 ease-[cubic-bezier(0.23,1,0.32,1)]"
          style={{ width: `${percent}%` }}
        />
      </div>
      {campaign.demo && <p className="text-xs text-muted-foreground">Campaña de demostración con aportes simulados.</p>}
    </div>
  );
}
