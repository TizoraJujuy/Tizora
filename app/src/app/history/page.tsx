"use client";

import { ExternalLink, RefreshCw } from "lucide-react";
import { useAuth, WalletButton } from "@/features/auth";
import { useDemoHistory } from "@/features/demo";
import { Button } from "@/shared/components/ui/Button";
import { Card } from "@/shared/components/ui/Card";
import { getExplorerUrl, shortenAddress } from "@/shared/lib/constants";

export default function HistoryPage() {
  const { isConnected } = useAuth();
  const { data: history, isLoading, refetch, isFetching } = useDemoHistory(15);

  if (!isConnected) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <Card
          title="Historial de transacciones"
          description="Conectá tu wallet para consultar tus últimas transacciones en Devnet."
          className="text-center"
        >
          <div className="mt-4 flex justify-center">
            <WalletButton />
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">
            Historial de transacciones
          </h1>
          <p className="text-sm text-muted-foreground">
            Últimas 15 firmas registradas para tu wallet en Devnet.
          </p>
        </div>

        <Button
          variant="outline"
          onClick={() => refetch()}
          isLoading={isFetching}
        >
          <RefreshCw className="h-4 w-4" />
          Actualizar
        </Button>
      </div>

      <Card>
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-12 animate-pulse rounded-lg bg-muted"
              />
            ))}
          </div>
        ) : !history || history.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">
            No se encontraron transacciones recientes para esta wallet.
          </p>
        ) : (
          <ul className="divide-y divide-border">
            {history.map((tx) => (
              <li
                key={tx.signature}
                className="flex flex-wrap items-center justify-between gap-3 py-3"
              >
                <div>
                  <p className="font-mono text-sm font-medium text-foreground">
                    {shortenAddress(tx.signature, 8)}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Slot {tx.slot}
                    {tx.blockTime
                      ? ` • ${new Date(tx.blockTime * 1000).toLocaleString("es-AR")}`
                      : ""}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      tx.err
                        ? "bg-destructive/15 text-destructive"
                        : "bg-success/15 text-success"
                    }`}
                  >
                    {tx.err ? "Error" : "Confirmada"}
                  </span>

                  <a
                    href={getExplorerUrl(tx.signature)}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
                  >
                    Explorer
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
