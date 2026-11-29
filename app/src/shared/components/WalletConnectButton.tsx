"use client";

import { useEffect, useState } from "react";
import { usePrivy } from "@privy-io/react-auth";
import { useWallet } from "@solana/wallet-adapter-react";
import { WalletMultiButton } from "@solana/wallet-adapter-react-ui";
import { Check, Copy, ExternalLink, LogOut, Wallet } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/shared/components/ui/Button";
import { useWalletBalance } from "@/shared/hooks/useWalletBalance";
import { PRIVY_APP_ID, getExplorerUrl, shortenAddress } from "@/shared/lib/constants";

function WalletAddressBadge({
  address,
  label,
  balance,
  isError,
}: {
  address: string | null;
  label: string;
  balance: number | null | undefined;
  isError: boolean;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
      toast.success("Dirección copiada al portapapeles");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("No se pudo copiar la dirección");
    }
  };

  return (
    <div className="inline-flex items-center gap-1.5 rounded-lg border border-border/60 bg-muted/50 p-1 pl-2.5 text-xs text-muted-foreground">
      <Wallet className="h-3.5 w-3.5 text-primary" />
      <span className="font-mono text-foreground">{label}</span>

      {typeof balance === "number" && (
        <span className="hidden tabular-nums sm:inline">
          · {balance.toFixed(2)} SOL
        </span>
      )}
      {isError && <span className="hidden sm:inline">· RPC error</span>}

      {address && (
        <div className="ml-1 flex items-center gap-0.5 border-l border-border/60 pl-1">
          <button
            type="button"
            onClick={handleCopy}
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
            title="Copiar dirección completa"
            aria-label="Copiar dirección completa"
          >
            {copied ? (
              <Check className="h-3.5 w-3.5 text-success" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
          <a
            href={getExplorerUrl(address, "address")}
            target="_blank"
            rel="noreferrer"
            className="rounded p-1 text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
            title="Ver en Solana Explorer (Devnet)"
            aria-label="Ver en Solana Explorer"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}
    </div>
  );
}

function AdapterWalletConnectButton() {
  const { connected, publicKey } = useWallet();
  const address = publicKey ? publicKey.toBase58() : null;
  const { data: balance, isError } = useWalletBalance(address);

  return (
    <div className="flex items-center gap-2">
      {connected && address && (
        <div className="hidden md:inline-flex">
          <WalletAddressBadge
            address={address}
            label={shortenAddress(address, 4)}
            balance={balance}
            isError={isError}
          />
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
      <WalletAddressBadge
        address={solanaAddress}
        label={label}
        balance={balance}
        isError={isError}
      />
      <Button
        variant="outline"
        className="h-9 px-2.5"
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
