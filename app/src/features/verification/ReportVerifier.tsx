"use client";

import { useRef, useState } from "react";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { downloadReport, verifyReport, type PublishedReport, type VerificationStatus } from "./verify";

const outcomes = {
  VERIFIED: {
    title: "Integridad verificada",
    description: "La huella del archivo coincide con la rendición publicada en Solana Devnet.",
    style: "bg-success-surface text-success",
  },
  MISMATCH: {
    title: "El documento no coincide",
    description: "El archivo o la prueba de publicación difiere de la rendición registrada.",
    style: "bg-error-surface text-destructive",
  },
  NOT_FOUND: {
    title: "Rendición no encontrada",
    description: "No encontramos el archivo o su registro en Solana Devnet.",
    style: "bg-muted text-secondary",
  },
  RPC_ERROR: {
    title: "Verificación no disponible",
    description: "No pudimos consultar Solana Devnet. Volvé a intentarlo.",
    style: "bg-warning-surface text-warning",
  },
} satisfies Record<VerificationStatus, { title: string; description: string; style: string }>;

export function ReportVerifier({ campaignId, report }: { campaignId: string; report?: PublishedReport | null }) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);
  const outcome = status ? outcomes[status] : null;

  async function verify(source: "original" | "local") {
    if (!report || inFlight.current || (source === "local" && !file)) return;
    inFlight.current = true;
    setBusy(true);
    setStatus(null);
    setError("");
    try {
      const bytes = source === "local" && file ? await file.arrayBuffer() : await downloadReport(report);
      setStatus(bytes ? await verifyReport(report, campaignId, bytes) : "NOT_FOUND");
    } catch {
      setError("No pudimos leer el archivo o iniciar la verificación.");
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }

  return (
    <Card title={report ? `Rendición v${report.version} en Solana Devnet` : "Rendición pendiente de publicación"}>
      {report ? (
        <div className="space-y-4">
          <p className="text-sm text-muted-foreground">Compará la huella del documento original o de una copia de tu equipo con el registro público. La coincidencia confirma la integridad del archivo. La entrega física y la autenticidad de los comprobantes se validan por separado.</p>
          <Button onClick={() => verify("original")} isLoading={busy} disabled={busy}>Verificar original</Button>
          <div className="space-y-2">
            <label htmlFor="local-report" className="block text-sm font-medium">Copia local</label>
            <input id="local-report" className="control block w-full min-w-0 py-1 file:me-2 file:min-h-9 file:cursor-pointer file:rounded-field file:border-0 file:bg-muted file:px-2 file:text-sm file:font-semibold file:text-secondary"
              type="file" disabled={busy} onChange={(event) => {
                setFile(event.target.files?.[0] ?? null);
                setStatus(null);
                setError("");
              }} />
            <Button variant="outline" isLoading={busy} disabled={!file || busy} onClick={() => verify("local")}>Verificar copia local</Button>
          </div>
          <a href={`https://explorer.solana.com/tx/${encodeURIComponent(report.signature)}?cluster=devnet`}
            target="_blank" rel="noreferrer" className="inline-block text-sm font-medium text-primary underline underline-offset-4 transition-opacity duration-150 hover:opacity-80">
            Ver transacción en Explorer
          </a>
          {busy && <p role="status" className="text-sm text-muted-foreground">Verificando rendición…</p>}
          {outcome && (
            <div role="status" className={`rounded-field p-4 text-sm ${outcome.style}`}>
              <p className="font-semibold">{outcome.title}</p>
              <p className="mt-1">{outcome.description}</p>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-field bg-error-surface p-4 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      ) : <p role="status" className="rounded-field bg-muted p-4 text-sm text-secondary">Esta campaña todavía no tiene una rendición pública.</p>}
    </Card>
  );
}
