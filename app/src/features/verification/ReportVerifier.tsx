"use client";

import { useRef, useState } from "react";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { downloadReport, verifyReport, type PublishedReport, type VerificationStatus } from "./verify";

const outcomes = {
  VERIFIED: "El SHA-256 del archivo coincide con la rendición publicada en Devnet.",
  MISMATCH: "El archivo o la prueba de publicación difiere de la rendición registrada.",
  NOT_FOUND: "No encontramos el archivo o una cuenta de publicación en Devnet.",
  RPC_ERROR: "No pudimos consultar las cuentas de Devnet. Volvé a intentarlo.",
} satisfies Record<VerificationStatus, string>;

export function ReportVerifier({ campaignId, report }: { campaignId: string; report?: PublishedReport | null }) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<VerificationStatus | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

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
          <p className="text-sm text-muted-foreground">Compará el SHA-256 del original o de un archivo de tu equipo con la cuenta pública.</p>
          <Button onClick={() => verify("original")} isLoading={busy} disabled={busy}>Verificar original</Button>
          <div className="space-y-2">
            <label htmlFor="local-report" className="block text-sm font-medium">Copia local</label>
            <input id="local-report" className="block w-full max-w-full rounded-lg border border-border/70 px-2.5 py-1.5 text-sm transition-colors duration-150 hover:border-primary/50 file:me-3 file:cursor-pointer file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-1.5 file:text-sm file:font-medium file:text-secondary-foreground"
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
          {status && (
            <div
              role="status"
              className={`rounded-lg border px-3.5 py-2.5 text-sm ${
                status === "VERIFIED"
                  ? "border-success/30 bg-success/10 text-success"
                  : "border-destructive/30 bg-destructive/10 text-destructive"
              }`}
            >
              <strong className="font-semibold">{status}</strong> {outcomes[status]}
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      ) : <p role="status"><strong>NOT_FOUND</strong> Esta campaña todavía no tiene una rendición pública.</p>}
    </Card>
  );
}
