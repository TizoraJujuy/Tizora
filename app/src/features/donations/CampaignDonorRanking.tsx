import { Trophy } from "lucide-react";
import { Card } from "@/shared/components/ui/Card";
import type { DonorRankingEntry } from "@/shared/lib/campaigns";
import { formatUsdMinor } from "@/shared/lib/usd";

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  day: "2-digit",
  month: "short",
  year: "numeric",
});

export function CampaignDonorRanking({ ranking }: { ranking: DonorRankingEntry[] }) {
  return (
    <Card
      title="Ranking de donantes"
      description="Solo figuran en este ranking quienes donaron tras iniciar sesión o registrarse como donante. Los aportes anónimos suman a la meta pero no aparecen con nombre."
    >
      {ranking.length === 0 ? (
        <p className="rounded-field bg-muted p-4 text-sm text-muted-foreground">
          Todavía no hay donantes identificados en esta campaña. ¡Iniciá sesión o registrate como donante al aportar para aparecer primero!
        </p>
      ) : (
        <ol className="space-y-2">
          {ranking.map((entry) => (
            <li
              key={`${entry.rank}-${entry.donorName}-${entry.donatedAt}`}
              className="flex flex-wrap items-center justify-between gap-3 rounded-field bg-muted px-4 py-3 text-sm"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                    entry.rank === 1
                      ? "bg-primary text-primary-foreground"
                      : "bg-surface text-foreground border border-border"
                  }`}
                >
                  {entry.rank === 1 ? <Trophy className="h-3.5 w-3.5" aria-hidden="true" /> : `#${entry.rank}`}
                </span>
                <div className="min-w-0">
                  <p className="font-semibold text-foreground truncate">{entry.donorName}</p>
                  <p className="text-xs text-muted-foreground">
                    Último aporte: {dateFormatter.format(new Date(entry.donatedAt))}
                  </p>
                </div>
              </div>
              <span className="font-semibold tabular-nums text-primary">
                {formatUsdMinor(entry.totalMinor)}
              </span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
