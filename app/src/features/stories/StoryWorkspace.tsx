"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { z } from "zod";
import { RoleGate } from "@/features/auth/components/RoleGate";
import { useAuth } from "@/features/auth/AuthProvider";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { ApiError } from "@/shared/lib/api";
import { formatUsdMinor, parseUsdMinor } from "@/shared/lib/usd";
import {
  imageLabels, imageSlot, publicationLabels, storyDetail, storySummary,
  type Story, type StoryImage, type StorySummary,
} from "@/shared/lib/stories";
import { StoryContent, StoryPhoto } from "./StoryContent";

type Role = "ADMIN" | "SCHOOL";
type Mutate = (suffix: string, method: string, body?: BodyInit) => Promise<void>;

export function StoryWorkspace({ role }: { role: Role }) {
  const { session } = useAuth();
  return <RoleGate roles={[role]}><Workspace key={session?.user.id} role={role} /></RoleGate>;
}

function Workspace({ role }: { role: Role }) {
  const { request } = useAuth();
  const admin = role === "ADMIN";
  const path = admin ? "/admin/campaigns" : "/school/campaigns";
  const [rows, setRows] = useState<StorySummary[]>([]);
  const [selected, setSelected] = useState<Story | null>(null);
  const [editorRevision, setEditorRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const abort = new AbortController();
    const query = admin ? "?publicationStatus=PENDING_REVIEW" : "";
    request(path + query, { signal: abort.signal })
      .then(async (response) => z.array(storySummary).parse(await response.json()))
      .then((results) => { if (!abort.signal.aborted) setRows(results); })
      .catch(() => { if (!abort.signal.aborted) setError("No pudimos cargar las campañas STORY."); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [admin, path, request]);

  async function perform(url: string, options?: RequestInit) {
    setBusy(true);
    setError("");
    try {
      const response = await request(url, options);
      const detail = storyDetail.parse(await response.json());
      setSelected(detail);
      if (!options || url === path + "/" + detail.id) setEditorRevision((revision) => revision + 1);
      setRows((previous) => {
        if (admin && detail.publicationStatus !== "PENDING_REVIEW") {
          return previous.filter((row) => row.id !== detail.id);
        }
        return previous.some((row) => row.id === detail.id)
          ? previous.map((row) => row.id === detail.id ? detail : row)
          : [detail, ...previous];
      });
    } catch (cause) {
      const code = cause instanceof ApiError ? cause.code : undefined;
      if (code === "VERSION_CONFLICT") setError("La campaña cambió. Abrila de nuevo antes de seguir.");
      else if (code === "FORBIDDEN") setError("Esta acción requiere una cuenta autorizada de una escuela verificada o de administración.");
      else if (code === "IMAGE_TOO_LARGE") setError("La foto supera el límite de 2 MiB.");
      else if (code === "INVALID_IMAGE") setError("Elegí una foto PNG o JPEG válida.");
      else if (code === "IMAGE_LIMIT_REACHED") setError("La galería admite hasta cuatro fotos.");
      else setError("No se pudo completar la acción. Revisá los datos e intentá nuevamente.");
    } finally {
      setBusy(false);
    }
  }

  const mutate: Mutate = async (suffix, method, body) => {
    if (selected) await perform(path + "/" + selected.id + suffix, { method, body });
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <h1 className="text-3xl font-bold">{admin ? "Revisión de campañas" : "Campañas STORY"}</h1>
      {error && <p role="alert" className="rounded-field bg-error-surface p-3 text-destructive">{error}</p>}
      {!admin && <Card title="Crear borrador">
        <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
          event.preventDefault();
          const title = new FormData(event.currentTarget).get("title");
          void perform(path, { method: "POST", body: JSON.stringify({ title }) });
        }}>
          <label className="grow text-sm">Título<input name="title" minLength={3} maxLength={80} required className="control mt-1 block w-full" /></label>
          <Button type="submit" disabled={busy}>Crear borrador</Button>
        </form>
      </Card>}
      <Card title={admin ? "Pendientes de revisión" : "Mis campañas"}>
        {loading ? <p role="status">Cargando…</p> : rows.length === 0 ? <p>Por ahora no hay campañas.</p> :
          <ul className="divide-y divide-border">{rows.map((row) => (
            <li key={row.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>{row.title} · {publicationLabels[row.publicationStatus]}</span>
              <Button variant="outline" disabled={busy} onClick={() => void perform(path + "/" + row.id)}>Abrir</Button>
            </li>
          ))}</ul>}
      </Card>
      {selected && <div className="space-y-4">
        <Card title={selected.title}>
          <p role="status">{publicationLabels[selected.publicationStatus]}</p>
          {selected.reviewNote && <p className="mt-2 bg-warning-surface p-2 text-warning">{selected.reviewNote}</p>}
          {selected.publicationStatus === "PUBLISHED" && <Link className="text-primary underline" href={"/campaigns/" + selected.id}>Ver campaña publicada</Link>}
        </Card>
        {!admin && ["DRAFT", "CHANGES_REQUESTED"].includes(selected.publicationStatus) ? (
          <StoryEditor key={selected.id + ":" + editorRevision} story={selected} busy={busy} mutate={mutate} />
        ) : <>
          {selected.summary && <p className="text-muted-foreground">{selected.summary}</p>}
          {selected.images.filter((image) => image.slot === "BANNER").map((image) => <PrivatePhoto key={image.id} image={image} version={selected.rowVersion} />)}
          <StoryContent story={selected} photo={(image) => <PrivatePhoto image={image} version={selected.rowVersion} />} />
          {admin && selected.publicationStatus === "PENDING_REVIEW" &&
            <Card title="Decisión">
              <form className="space-y-3" onSubmit={(event) => {
                event.preventDefault();
                const note = new FormData(event.currentTarget).get("note");
                void mutate("/review", "POST", JSON.stringify({ rowVersion: selected.rowVersion, decision: "REQUEST_CHANGES", note }));
              }}>
                <label className="block text-sm">Motivo para devolver<textarea name="note" className="control mt-1 block w-full py-2" required maxLength={1500} /></label>
                <div className="flex flex-wrap gap-2">
                  <Button type="button" disabled={busy} onClick={() => void mutate("/review", "POST", JSON.stringify({ rowVersion: selected.rowVersion, decision: "APPROVE" }))}>Aprobar y publicar</Button>
                  <Button type="submit" disabled={busy} variant="outline">Solicitar cambios</Button>
                </div>
              </form>
            </Card>}
        </>}
      </div>}
    </div>
  );
}

function PrivatePhoto({ image, version }: { image: StoryImage; version: number }) {
  const { request } = useAuth();
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const abort = new AbortController();
    let objectUrl: string | undefined;
    request(image.url.replace(/^\/api\/v1/, ""), { signal: abort.signal })
      .then((response) => response.blob())
      .then((blob) => {
        if (abort.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
        setFailed(false);
      })
      .catch(() => { if (!abort.signal.aborted) setFailed(true); });
    return () => {
      abort.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [image.url, request, version]);
  if (failed) return <p role="status">No pudimos cargar la foto.</p>;
  return url ? <StoryPhoto image={image} src={url} /> : <p role="status">Cargando foto…</p>;
}

function StoryEditor({ story, busy, mutate }: { story: Story; busy: boolean; mutate: Mutate }) {
  const [resources, setResources] = useState(() => story.resources.map((resource) => resource.id));
  const [budgetError, setBudgetError] = useState("");

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const items = resources.map((key, sortOrder) => ({
      name: data.get(key + "-name"), description: data.get(key + "-description"),
      quantity: Number(data.get(key + "-quantity")), unitLabel: data.get(key + "-unit"),
      unitCostMinor: parseUsdMinor(String(data.get(key + "-cost") ?? "")), sortOrder,
    }));
    if (items.some((item) => !item.unitCostMinor)) {
      setBudgetError("Ingresá costos positivos en USD con hasta dos decimales.");
      return;
    }
    setBudgetError("");
    void mutate("", "PUT", JSON.stringify({
      rowVersion: story.rowVersion, title: data.get("title"), summary: data.get("summary"),
      description: data.get("description"), expectedImpact: data.get("expectedImpact"),
      closingMessage: data.get("closingMessage"), resources: items,
    }));
  }

  return <>
    <Card title="Contenido y presupuesto">
      <form className="space-y-4" onSubmit={save}>
        <label className="block text-sm">Título<input name="title" defaultValue={story.title} minLength={3} maxLength={80} required className="control mt-1 block w-full" /></label>
        <label className="block text-sm">Resumen<input name="summary" defaultValue={story.summary ?? ""} maxLength={240} className="control mt-1 block w-full" /></label>
        {([
          ["description", "Descripción", 2000], ["expectedImpact", "Impacto esperado", 3000],
          ["closingMessage", "Mensaje de cierre", 1500],
        ] as const).map(([name, label, limit]) => (
          <label className="block text-sm" key={name}>{label}
            <textarea name={name} defaultValue={story[name] ?? ""} maxLength={limit} className="control mt-1 block w-full py-2" />
          </label>
        ))}
        <p className="font-semibold">Recursos solicitados</p>
        {resources.map((key, index) => {
          const resource = story.resources.find((item) => item.id === key);
          return <fieldset key={key} className="grid gap-3 rounded-field border border-border p-3 sm:grid-cols-2">
            <legend className="px-1">Recurso {index + 1}</legend>
            <label className="block text-sm">Nombre<input required name={key + "-name"} maxLength={160} defaultValue={resource?.name} className="control mt-1 block w-full" /></label>
            <label className="block text-sm">Descripción opcional<input name={key + "-description"} maxLength={1000} defaultValue={resource?.description ?? ""} className="control mt-1 block w-full" /></label>
            <label className="block text-sm">Cantidad<input required name={key + "-quantity"} type="number" min={1} max={2147483647} defaultValue={resource?.quantity ?? 1} className="control mt-1 block w-full" /></label>
            <label className="block text-sm">Unidad<input required name={key + "-unit"} maxLength={40} defaultValue={resource?.unitLabel} className="control mt-1 block w-full" /></label>
            <label className="block text-sm">Costo unitario (USD)<input required name={key + "-cost"} inputMode="decimal" defaultValue={resource ? minorInput(resource.unitCostMinor) : ""} className="control mt-1 block w-full" /></label>
            <Button type="button" variant="outline" disabled={busy} onClick={() => setResources((keys) => keys.filter((item) => item !== key))}>Quitar recurso</Button>
          </fieldset>;
        })}
        {budgetError && <p role="alert" className="text-destructive">{budgetError}</p>}
        <p className="text-sm">Presupuesto guardado · {formatUsdMinor(story.goalMinor)}</p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" disabled={busy || resources.length >= 30} onClick={() => setResources((keys) => [...keys, crypto.randomUUID()])}>Agregar recurso</Button>
          <Button type="submit" disabled={busy}>Guardar borrador</Button>
        </div>
      </form>
    </Card>
    <Card title="Fotografías" className="space-y-3">
      {story.images.map((image) => <div key={image.id} className="space-y-2">
        <p className="font-medium">{imageLabels[image.slot]}</p>
        <PrivatePhoto image={image} version={story.rowVersion} />
        <Button variant="outline" disabled={busy} onClick={() => void mutate("/images/" + image.id + "?rowVersion=" + story.rowVersion, "DELETE")}>Quitar foto</Button>
      </div>)}
      <form className="grid gap-2 sm:grid-cols-2" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        const slot = imageSlot.parse(data.get("slot"));
        data.delete("slot");
        data.set("rowVersion", String(story.rowVersion));
        void mutate("/images/" + (slot === "GALLERY" ? "gallery" : slot), slot === "GALLERY" ? "POST" : "PUT", data);
      }}>
        <label className="block text-sm">Posición<select name="slot" className="control mt-1 block w-full">
          {imageSlot.options.map((slot) => <option key={slot} value={slot}>{imageLabels[slot]}</option>)}
        </select></label>
        <label className="block text-sm">Foto PNG o JPEG<input required type="file" name="file" accept="image/png,image/jpeg" className="control mt-1 block w-full py-2" /></label>
        <label className="block text-sm">Texto alternativo<input name="altText" required maxLength={180} className="control mt-1 block w-full" /></label>
        <label className="block text-sm">Epígrafe opcional<input name="caption" maxLength={240} className="control mt-1 block w-full" /></label>
        <Button type="submit" disabled={busy}>Guardar foto</Button>
      </form>
    </Card>
    <Card title="Enviar a revisión" className="space-y-2">
      <p className="text-sm">Guardá el contenido, cargá el banner y revisá el presupuesto antes de enviar.</p>
      <Button disabled={busy} onClick={() => void mutate("/submit", "POST", JSON.stringify({ rowVersion: story.rowVersion }))}>Enviar a revisión</Button>
    </Card>
  </>;
}

function minorInput(minor: string) {
  const digits = minor.padStart(3, "0");
  return digits.slice(0, -2) + "." + digits.slice(-2);
}
