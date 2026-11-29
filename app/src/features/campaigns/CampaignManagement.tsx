"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/features/auth/AuthProvider";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { ApiError } from "@/shared/lib/api";
import { campaignStatus, campaignStatusLabels, getCampaign, listCampaigns, type CampaignSummary } from "@/shared/lib/campaigns";
import { parseUsdMinor } from "@/shared/lib/usd";
import { deleteCampaign, listSchools, saveCampaign, type CampaignPayload } from "./campaignApi";

type Dialog = { action: "create" } | { action: "edit" | "delete"; campaign: CampaignSummary };

function mutationError(cause: unknown) {
  if (cause instanceof ApiError) {
    if (cause.status === 401) return "Tu sesión venció. Volvé a iniciar sesión.";
    if (cause.status === 403) return "Tu cuenta no tiene permiso para operar esta campaña.";
    if (cause.status === 409) return "El estado o los aportes de la campaña impiden este cambio.";
    if (cause.status === 404) return "La campaña ya no está disponible.";
  }
  return "No pudimos guardar el cambio. Volvé a intentarlo.";
}

export function CampaignManagement() {
  const { session, request } = useAuth();
  const user = session?.user;
  const queryClient = useQueryClient();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [q, setQuery] = useState("");
  const [status, setStatus] = useState<CampaignSummary["status"]>();
  const [dialog, setDialog] = useState<Dialog | null>(null);

  const campaigns = useQuery({
    queryKey: ["campaigns", { q, status }],
    queryFn: ({ signal }) => listCampaigns({ q, status }, signal),
  });
  const school = useQuery({
    queryKey: ["private", user?.id, "school"],
    queryFn: async ({ signal }) => (await listSchools(request, signal)).find(({ id }) => id === user?.schoolId) ?? null,
    enabled: user?.role === "SCHOOL",
  });
  const canCreate = school.data?.verificationStatus === "VERIFIED" || school.data?.verificationStatus === "VERIFIED_DEMO";

  async function refresh() {
    setDialog(null);
    await queryClient.invalidateQueries({ queryKey: ["campaigns"] });
    router.refresh();
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-primary">Gestionar campañas</h1>
        {canCreate && <Button onClick={() => setDialog({ action: "create" })}>Nueva campaña</Button>}
      </div>
      {user?.role === "SCHOOL" && (
        school.isPending ? <p role="status">Consultando la escuela…</p> :
        school.isError ? (
          <div className="flex flex-wrap items-center gap-2">
            <p role="alert">No pudimos consultar la escuela asociada.</p>
            <Button variant="outline" onClick={() => void school.refetch()}>Reintentar</Button>
          </div>
        ) : !canCreate && (
          <p className="rounded-field bg-muted p-3">La escuela necesita estar verificada para crear campañas.</p>
        )
      )}
      <Card>
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          setQuery(search.trim());
        }}>
          <label className="min-w-0 flex-1 text-sm font-medium">
            Buscar campañas
            <input className="control block w-full" type="search" value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <Button type="submit" variant="outline">Buscar</Button>
        </form>
        <div aria-label="Filtrar por estado" role="group" className="mt-4 flex flex-wrap gap-2">
          <Button variant={status ? "outline" : "primary"} aria-pressed={!status} onClick={() => setStatus(undefined)}>
            Todas
          </Button>
          {campaignStatus.options.map((state) => (
            <Button key={state} variant={status === state ? "primary" : "outline"} aria-pressed={status === state}
              onClick={() => setStatus(state)}>
              {campaignStatusLabels[state]}
            </Button>
          ))}
        </div>
      </Card>
      {campaigns.isPending && <p role="status">Cargando campañas…</p>}
      {campaigns.isError && (
        <div className="flex flex-wrap items-center gap-2">
          <p role="alert">No pudimos cargar las campañas.</p>
          <Button variant="outline" onClick={() => void campaigns.refetch()}>Reintentar</Button>
        </div>
      )}
      {campaigns.data?.length === 0 && <p>No hay campañas para esta búsqueda.</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {campaigns.data?.map((campaign) => {
          const ownsCampaign = user?.role === "SCHOOL" && user.schoolId === campaign.school.id;
          const open = campaign.status === "OPEN";
          const canDelete = open && campaign.creditedMinor === "0" && (ownsCampaign || user?.role === "ADMIN");
          return (
            <Card key={campaign.id} title={campaign.title} description={`${campaign.school.name} · ${campaign.school.region}`}>
              <CampaignProgress campaign={campaign} />
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <Link className="action action-secondary" href={`/campaigns/${campaign.id}`}>Ver campaña</Link>
                {(ownsCampaign || user?.role === "ADMIN") && (
                  <Link className="action action-secondary" href={`/campaigns/${campaign.id}/operations`}>Operaciones</Link>
                )}
                {ownsCampaign && open && (
                  <Button variant="outline" onClick={() => setDialog({ action: "edit", campaign })}>Editar</Button>
                )}
                {canDelete && (
                  <Button variant="destructive" onClick={() => setDialog({ action: "delete", campaign })}>Eliminar</Button>
                )}
              </div>
            </Card>
          );
        })}
      </div>
      {dialog && <CampaignDialog dialog={dialog} onClose={() => setDialog(null)} onSaved={refresh} />}
    </div>
  );
}

function CampaignDialog({ dialog, onClose, onSaved }: {
  dialog: Dialog;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const { request } = useAuth();
  const modal = useRef<HTMLDialogElement>(null);
  const [error, setError] = useState("");
  const campaign = dialog.action !== "create" ? dialog.campaign : undefined;
  const editing = dialog.action === "edit";
  const deleting = dialog.action === "delete";
  const detail = useQuery({
    queryKey: ["campaigns", "detail", campaign?.id],
    queryFn: async ({ signal }) => {
      if (!campaign) throw new Error("Falta la campaña.");
      const current = await getCampaign(campaign.id, signal);
      if (!current) throw new ApiError(404);
      return current;
    },
    enabled: editing,
    staleTime: 0,
  });

  useEffect(() => {
    modal.current?.showModal();
  }, []);

  const change = useMutation({
    mutationFn: async (payload: CampaignPayload | null) => {
      if (payload) return saveCampaign(request, payload, campaign?.id);
      if (deleting && campaign) return deleteCampaign(request, campaign.id);
      throw new Error("Falta la campaña.");
    },
    onSuccess: async () => {
      toast.success(deleting ? "Campaña eliminada." : editing ? "Campaña actualizada." : "Campaña creada.");
      await onSaved();
    },
    onError: (cause) => setError(mutationError(cause)),
  });

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (change.isPending) return;
    setError("");
    if (deleting) {
      change.mutate(null);
      return;
    }

    const data = new FormData(event.currentTarget);
    const title = String(data.get("title") ?? "").trim();
    const description = String(data.get("description") ?? "").trim();
    const amount = data.get("goal");
    const goalMinor = amount === null ? undefined : parseUsdMinor(String(amount));
    if (title.length < 3 || title.length > 80) {
      setError("El título debe tener entre 3 y 80 caracteres.");
    } else if (amount !== null && (!goalMinor || goalMinor.length > 18)) {
      setError("Ingresá una meta positiva con hasta dos decimales y hasta 18 dígitos en centavos.");
    } else if (description.length > 2000) {
      setError("La descripción admite hasta 2000 caracteres.");
    } else {
      change.mutate({ title, description, goalMinor: goalMinor ?? undefined });
    }
  }

  const current = editing ? detail.data : campaign;
  const goal = current?.goalMinor.padStart(3, "0");
  const title = deleting ? "Eliminar campaña" : editing ? "Editar campaña" : "Nueva campaña";
  return (
    <dialog ref={modal} onClose={onClose} aria-labelledby="campaign-dialog-title"
      onCancel={(event) => { if (change.isPending) event.preventDefault(); }}
      className="m-auto max-h-[90dvh] w-[min(92vw,32rem)] overflow-auto rounded-panel border border-border bg-surface p-5 text-foreground backdrop:bg-black/50">
      <h2 id="campaign-dialog-title" className="mb-4 text-xl font-semibold">{title}</h2>
      <form onSubmit={submit} className="space-y-4">
        {deleting && <p>¿Querés eliminar «{campaign?.title}»?</p>}
        {editing && detail.isPending && <p role="status">Cargando detalle…</p>}
        {editing && detail.isError && <p role="alert">No pudimos cargar el detalle de la campaña.</p>}
        {!deleting && (!editing || detail.data) && (
          <fieldset disabled={change.isPending} className="space-y-3">
            <label className="block text-sm">Título
              <input className="control block w-full" name="title" defaultValue={current?.title} minLength={3} maxLength={80} required />
            </label>
            <label className="block text-sm">Descripción
              <textarea className="control block w-full" name="description" defaultValue={detail.data?.description} rows={4} maxLength={2000} />
            </label>
            {(!current || current.creditedMinor === "0") ? (
              <label className="block text-sm">Meta en USD
                <input className="control block w-full" name="goal" inputMode="decimal" required
                  defaultValue={goal ? `${goal.slice(0, -2)},${goal.slice(-2)}` : ""} />
              </label>
            ) : <p className="text-sm text-muted-foreground">La meta ya tiene aportes registrados.</p>}
          </fieldset>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={change.isPending} onClick={() => modal.current?.close()}>Cancelar</Button>
          <Button type="submit" variant={deleting ? "destructive" : "primary"} isLoading={change.isPending}
            disabled={editing && !detail.data}>{deleting ? "Eliminar campaña" : "Guardar campaña"}</Button>
        </div>
      </form>
    </dialog>
  );
}
