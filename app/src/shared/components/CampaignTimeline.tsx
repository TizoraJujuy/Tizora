import { Card } from "@/shared/components/ui/Card";
import { campaignStatusLabels, type CampaignDetail } from "@/shared/lib/campaigns";

const dateFormatter = new Intl.DateTimeFormat("es-AR", {
  dateStyle: "long",
  timeZone: "America/Argentina/Jujuy",
});

export function CampaignTimeline({ timeline }: Pick<CampaignDetail, "timeline">) {
  return (
    <Card title="Línea de tiempo">
      {timeline.length === 0 ? (
        <p className="text-sm text-muted-foreground">Todavía no hay novedades.</p>
      ) : (
        <ol className="relative space-y-4 border-s border-border/70 ps-5">
          {timeline.map(({ type, at }) => (
            <li key={`${type}-${at}`} className="relative">
              <span
                aria-hidden="true"
                className="absolute -start-[25px] top-1.5 h-2.5 w-2.5 rounded-full bg-primary ring-4 ring-background"
              />
              <p className="font-medium">{type === "OPENED" ? "Apertura de la campaña" : campaignStatusLabels[type]}</p>
              <time dateTime={at} className="text-sm text-muted-foreground">
                {dateFormatter.format(new Date(at))}
              </time>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}
