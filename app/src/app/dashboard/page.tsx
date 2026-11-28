"use client";

import { Coins, Cpu, Wallet } from "lucide-react";
import { useAuth, WalletButton } from "@/features/auth";
import { DemoTxForm } from "@/features/demo";
import { Card } from "@/shared/components/ui/Card";
import { useProgram } from "@/shared/hooks/useProgram";
import { useSolanaBalance } from "@/shared/hooks/useSolanaBalance";
import { SOLANA_NETWORK } from "@/shared/lib/constants";

export default function DashboardPage() {
  const { isConnected, shortAddress } = useAuth();
  const { data: balance, isLoading: balanceLoading } = useSolanaBalance();
  const { isReady: programReady, programId } = useProgram();

  if (!isConnected) {
    return (
      <div className="mx-auto max-w-lg py-12">
        <Card
          title="Conectá tu wallet"
          description="Necesitás conectar una wallet de desarrollo (Devnet) para ver tu balance y enviar transacciones."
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
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Panel principal conectado a Solana ({SOLANA_NETWORK}).
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <div className="flex items-center gap-3">
            <Wallet className="h-5 w-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Wallet conectada</p>
              <p className="font-mono text-sm font-semibold text-foreground">
                {shortAddress}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <Coins className="h-5 w-5 text-accent" />
            <div>
              <p className="text-xs text-muted-foreground">Balance Devnet</p>
              <p className="text-sm font-semibold text-foreground">
                {balanceLoading
                  ? "Cargando..."
                  : `${(balance ?? 0).toFixed(4)} SOL`}
              </p>
            </div>
          </div>
        </Card>

        <Card>
          <div className="flex items-center gap-3">
            <Cpu className="h-5 w-5 text-primary" />
            <div>
              <p className="text-xs text-muted-foreground">Programa Anchor</p>
              <p className="text-sm font-semibold text-foreground">
                {programReady && programId
                  ? "Configurado"
                  : "Sin NEXT_PUBLIC_PROGRAM_ID"}
              </p>
            </div>
          </div>
        </Card>
      </div>

      <div className="max-w-xl">
        <DemoTxForm />
      </div>
    </div>
  );
}
