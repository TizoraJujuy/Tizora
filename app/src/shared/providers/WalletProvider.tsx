"use client";

import { useCallback, useMemo, useState, type ReactNode } from "react";
import { PrivyProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";
import { WalletError } from "@solana/wallet-adapter-base";
import {
  ConnectionProvider,
  WalletProvider as SolanaWalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster, toast } from "sonner";
import { useTheme } from "@/shared/hooks/useTheme";
import { PRIVY_APP_ID, SOLANA_RPC_URL } from "@/shared/lib/constants";

interface WalletProviderProps {
  children: ReactNode;
}

export function WalletProvider({ children }: WalletProviderProps) {
  const theme = useTheme();
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  // Array vacío: auto-detecta Phantom, Solflare y wallets estándar del navegador
  const wallets = useMemo(() => [], []);

  // Solo inicializar conectores de Privy cuando hay App ID configurado
  const solanaConnectors = useMemo(
    () =>
      PRIVY_APP_ID
        ? toSolanaWalletConnectors({ shouldAutoConnect: false })
        : undefined,
    []
  );

  const handleWalletError = useCallback((error: WalletError) => {
    toast.error(error.message || "No se pudo conectar la wallet.");
  }, []);

  const coreTree = (
    <ConnectionProvider endpoint={SOLANA_RPC_URL}>
      <SolanaWalletProvider
        wallets={wallets}
        autoConnect
        onError={handleWalletError}
      >
        <WalletModalProvider>
          {children}
          <Toaster theme={theme} className="tizora-toaster" richColors position="bottom-right" />
        </WalletModalProvider>
      </SolanaWalletProvider>
    </ConnectionProvider>
  );

  return (
    <QueryClientProvider client={queryClient}>
      {PRIVY_APP_ID && solanaConnectors ? (
        <PrivyProvider
          appId={PRIVY_APP_ID}
          config={{
            loginMethods: ["email", "google", "wallet"],
            appearance: {
              theme,
              accentColor: theme === "dark" ? "#C5ACD8" : "#633874",
              walletChainType: "solana-only",
              showWalletLoginFirst: false,
            },
            embeddedWallets: {
              solana: {
                createOnLogin: "users-without-wallets",
              },
            },
            externalWallets: {
              solana: {
                connectors: solanaConnectors,
              },
            },
          }}
        >
          {coreTree}
        </PrivyProvider>
      ) : (
        coreTree
      )}
    </QueryClientProvider>
  );
}
