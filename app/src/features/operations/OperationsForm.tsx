"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { CampaignProgress } from "@/shared/components/CampaignProgress";
import { CampaignTimeline } from "@/shared/components/CampaignTimeline";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { ApiError } from "@/shared/lib/api";
import { getCampaign, type CampaignDetail } from "@/shared/lib/campaigns";
import type { ReportMetadata } from "@/shared/lib/reports";
import { parseUsdMinor } from "@/shared/lib/usd";
import { confirmPublication, downloadPendingReport, runOperation } from "./operations";

const fieldClass = "control block w-full";
const base58Signature = /^[1-9A-HJ-NP-Za-km-z]{64,88}$/;
type Action = "purchase" | "delivery" | "report" | "download" | "publish";

function operationError(cause: unknown) {
  if (!(cause instanceof ApiError)) return "No pudimos completar la operación. Volvé a intentarlo.";
  if (cause.status === 401) return "Las credenciales son incorrectas.";
  if (cause.status === 403) return "El rol o la escuela de estas credenciales no autorizan esta operación.";
  if (cause.status === 400) return "Revisá los datos y la referencia del comprobante de demo.";
  if (cause.status === 409) return "El estado de la campaña o la prueba de publicación no permite esta operación.";
  return "No pudimos completar la operación. Volvé a intentarlo.";
}

export function OperationsForm({ initialCampaign }: { initialCampaign: CampaignDetail }) {
  const [role, setRole] = useState<"ADMIN" | "SCHOOL">("ADMIN");
  const [campaign, setCampaign] = useState(initialCampaign);
  const [report, setReport] = useState<ReportMetadata | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [ready, setReady] = useState(false);
  const inFlight = useRef(false);

  useEffect(() => setReady(true), []);

  const admin = role === "ADMIN";
  const purchase = admin && campaign.status === "FUNDED";
  const delivery = !admin && campaign.status === "PURCHASED";
  const generate = admin && campaign.status === "DELIVERED" && !report;
  const pending = admin && report?.status === "PENDING_CHAIN" ? report : null;

  async function handleOperation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (inFlight.current) return;
    const data = new FormData(event.currentTarget);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const action = submitter?.value as Action | undefined;
    const username = String(data.get("username") ?? "").trim();
    const password = String(data.get("password") ?? "");
    if (!username || username.includes(":") || !password) {
      setError("Ingresá el usuario y la contraseña de demo. El usuario no puede contener dos puntos.");
      return;
    }

    const description = String(data.get("description") ?? "").trim();
    const amountUsdMinor = parseUsdMinor(String(data.get("amount") ?? ""));
    const receiptRef = String(data.get("receiptRef") ?? "").trim();
    const signature = String(data.get("signature") ?? "").trim();
    if (action === "purchase" && (!description || !amountUsdMinor || !receiptRef)) {
      setError("Completá la descripción, el importe positivo y el comprobante de demo.");
      return;
    }
    if (action === "publish" && !base58Signature.test(signature)) {
      setError("Ingresá la firma de Devnet en formato base58.");
      return;
    }

    inFlight.current = true;
    setBusy(true);
    setMessage("");
    setError("");
    const credentials = { username, password };
    try {
      if ((action === "download" || action === "publish") && pending) {
        if (action === "download") {
          const blob = await downloadPendingReport(campaign.id, pending.version, credentials);
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `rendicion-${campaign.id}-v${pending.version}.json`;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
          setMessage("Se inició la descarga del archivo original de la rendición.");
        } else {
          const published = await confirmPublication(campaign.id, pending.version, credentials, signature);
          setReport(published);
          const updated = await getCampaign(campaign.id).catch(() => null);
          if (updated) setCampaign(updated);
          setMessage(published.status === "PUBLISHED" ? "Publicación confirmada en Devnet." : "La publicación sigue pendiente.");
        }
        return;
      }

      const operation = action === "purchase" && purchase && amountUsdMinor
        ? { type: "expenses" as const, expense: { description, amountUsdMinor, receiptRef } }
        : action === "delivery" && delivery
          ? { type: "delivery" as const }
          : action === "report" && generate
            ? { type: "reports" as const }
            : null;
      if (!operation) return;
      const result = await runOperation(campaign.id, credentials, operation);
      if (result.campaign) setCampaign(result.campaign);
      if (result.report) setReport(result.report);
      setMessage(operation.type === "expenses" ? "Compra registrada." :
        operation.type === "delivery" ? "Entrega confirmada." : "Rendición generada.");
    } catch (cause) {
      setError(operationError(cause));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <>
      <Card title="Estado de la campaña"><CampaignProgress campaign={campaign} /></Card>
      <Card title="Operar con un rol de demo">
        <label className="block text-sm font-medium">
          Rol
          <select
            value={role}
            disabled={busy}
            className={`mt-1 ${fieldClass}`}
            onChange={(event) => {
              setRole(event.target.value === "ADMIN" ? "ADMIN" : "SCHOOL");
              setError("");
              setMessage("");
            }}
          >
            <option value="ADMIN">Administración</option>
            <option value="SCHOOL">Escuela</option>
          </select>
        </label>
        {(purchase || delivery || generate || pending) ? (
          <form key={role} autoComplete="off" onSubmit={handleOperation} className="mt-4 space-y-4">
            <fieldset disabled={busy || !ready} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm">Usuario<input className={fieldClass} name="username" autoComplete="off" required /></label>
                <label className="text-sm">Contraseña<input className={fieldClass} name="password" type="password" autoComplete="off" required /></label>
              </div>
              {purchase && (
                <>
                  <label className="block text-sm">Descripción<input className={fieldClass} name="description" required /></label>
                  <label className="block text-sm">Importe en USD<input className={fieldClass} name="amount" inputMode="decimal" required /></label>
                  <label className="block text-sm">Referencia del comprobante de demo<input className={fieldClass} name="receiptRef" required /></label>
                  <Button type="submit" value="purchase" isLoading={busy}>Registrar compra</Button>
                </>
              )}
              {delivery && <Button type="submit" value="delivery" isLoading={busy}>Confirmar entrega</Button>}
              {generate && <Button type="submit" value="report" isLoading={busy}>Generar rendición</Button>}
              {pending && (
                <div className="space-y-3 rounded-field bg-muted p-4">
                  <p className="text-sm font-medium">Rendición v{pending.version} pendiente de publicación</p>
                  <p className="text-sm">SHA-256 <code className="break-all">{pending.hashHex}</code></p>
                  <p className="text-sm text-muted-foreground">Descargá los bytes originales, publicá con el cliente local y pegá la firma de Devnet.</p>
                  <Button type="submit" variant="outline" value="download">Descargar JSON original</Button>
                  <label className="block text-sm">Firma de Devnet<input className={fieldClass} name="signature" /></label>
                  <Button type="submit" value="publish" isLoading={busy}>Confirmar publicación</Button>
                </div>
              )}
            </fieldset>
          </form>
        ) : <p className="mt-4 text-sm text-muted-foreground">Este rol no tiene una operación disponible en el estado actual.</p>}
        {report?.status === "PUBLISHED" && (
          <a className="mt-3 inline-block text-sm text-primary underline" target="_blank" rel="noreferrer"
            href={`https://explorer.solana.com/tx/${encodeURIComponent(report.signature)}?cluster=devnet`}>
            Ver publicación en Explorer
          </a>
        )}
        {message && <p role="status" className="mt-3 rounded-field bg-success-surface p-3 text-sm text-success">{message}</p>}
        {error && <p role="alert" className="mt-3 rounded-field bg-error-surface p-3 text-sm text-destructive">{error}</p>}
      </Card>
      <CampaignTimeline timeline={campaign.timeline} />
    </>
  );
}
