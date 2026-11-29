"use client";

import { Button } from "@/shared/components/ui/Button";

export function CampaignLoadError({ embedded = false }: { embedded?: boolean }) {
  const Heading = embedded ? "h3" : "h1";

  return (
    <div className="space-y-3 rounded-panel bg-error-surface p-5">
      <Heading className="text-lg font-bold text-destructive">
        {embedded ? "No pudimos cargar las campañas" : "No pudimos cargar la página"}
      </Heading>
      <p className="text-destructive">Volvé a intentarlo en unos segundos.</p>
      <Button type="button" variant="secondary" onClick={() => window.location.reload()}>
        Reintentar
      </Button>
    </div>
  );
}
