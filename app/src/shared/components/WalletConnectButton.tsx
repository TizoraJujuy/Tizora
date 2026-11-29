"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { LogOut, Wallet } from "lucide-react";
import { Button } from "@/shared/components/ui/Button";
import { useWalletBalance } from "@/shared/hooks/useWalletBalance";
import { PRIVY_APP_ID, shortenAddress } from "@/shared/lib/constants";

function AdapterWalletConnectButton() {
  const { connected, publicKey } = useWallet();
  const { data: balance, isError } = useWalletBalance();

  return (
    <div className="flex items-center gap-2">
      {connected && publicKey && (
        <div
          title={publicKey.toBase58()}
          className="hidden items-center gap-1.5 rounded-lg border border-border/60 bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground md:inline-flex"
        >
          <Wallet className="h-3.5 w-3.5 text-primary" />
          <span className="font-mono text-foreground">
            {shortenAddress(publicKey.toBase58(), 4)}
          </span>
          {typeof balance === "number" && (
            <span className="tabular-nums">· {balance.toFixed(2)} SOL</span>
          )}
          {isError && <span>· RPC sin respuesta</span>}
        </div>
      )}
      <WalletMultiButton
        style={{
          height: "2.5rem",
          borderRadius: "0.5rem",
          fontSize: "0.875rem",
          fontWeight: 500,
          padding: "0 0.875rem",
        }}
      >
        {!connected ? "Conectar wallet" : undefined}
      </WalletMultiButton>
    </div>
  );
}

function PrivyWalletConnectButton() {
  const { ready, authenticated, user, login, logout } = usePrivy();
  const solanaAddress =
    user?.wallet?.chainType === "solana" ? user.wallet.address : null;
  const { data: balance, isError } = useWalletBalance(solanaAddress);

  if (!ready) {
    return (
      <div
        aria-hidden="true"
        className="inline-flex h-10 w-40 items-center justify-center rounded-lg bg-muted/70 text-xs font-medium text-muted-foreground"
      >
        Cargando...
      </div>
    );
  }

  if (!authenticated) {
    return (
      <Button className="h-10 px-3.5" onClick={() => login()}>
        <Wallet className="h-4 w-4" />
        Entrar / Wallet
      </Button>
    );
  }

  const label = solanaAddress
    ? shortenAddress(solanaAddress, 4)
    : user?.email?.address || user?.google?.email || "Cuenta conectada";

  return (
    <div className="flex items-center gap-2">
      <div
        title={solanaAddress || label}
        className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/50 px-2.5 py-1.5 text-xs text-muted-foreground"
      >
        <Wallet className="h-3.5 w-3.5 text-primary" />
        <span className="font-mono text-foreground">{label}</span>
        {typeof balance === "number" && (
          <span className="hidden tabular-nums sm:inline">
            · {balance.toFixed(2)} SOL
          </span>
        )}
        {isError && <span className="hidden sm:inline">· RPC sin respuesta</span>}
      </div>
      <Button
        variant="outline"
        className="h-10 px-3"
        onClick={() => void logout()}
        aria-label="Cerrar sesión"
        title="Cerrar sesión"
      >
        <LogOut className="h-4 w-4" />
      </Button>
    </div>
  );
}

/**
 * Hydration-safe wallet connect button: uses Privy (Google/email + external wallets)
 * when NEXT_PUBLIC_PRIVY_APP_ID is configured, or falls back to Wallet Adapter.
 */
export function WalletConnectButton() {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return (
      <div
        aria-hidden="true"
        className="inline-flex h-10 w-36 items-center justify-center rounded-lg bg-muted/70 text-xs font-medium text-muted-foreground"
      >
        Conectar wallet
      </div>
    );
  }

  return PRIVY_APP_ID ? <PrivyWalletConnectButton /> : <AdapterWalletConnectButton />;
}
