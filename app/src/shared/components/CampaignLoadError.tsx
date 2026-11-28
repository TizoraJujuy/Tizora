"use client";

export function CampaignLoadError() {
  return (
    <div className="space-y-3 py-4">
      <h1 className="text-2xl font-bold">No pudimos cargar la página</h1>
      <p className="text-muted-foreground">Volvé a intentarlo en unos segundos.</p>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="min-h-11 rounded-lg border border-border px-4 font-medium text-primary hover:bg-muted"
      >
        Reintentar
      </button>
    </div>
  );
}
