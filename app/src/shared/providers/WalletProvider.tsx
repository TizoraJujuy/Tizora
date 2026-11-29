"use client";

import { useMemo, useState, type ReactNode } from "react";
import { PrivyProvider } from "@privy-io/react-auth";
import { toSolanaWalletConnectors } from "@privy-io/react-auth/solana";
import {
  ConnectionProvider,
  WalletProvider as SolanaWalletProvider,
} from "@solana/wallet-adapter-react";
import { WalletModalProvider } from "@solana/wallet-adapter-react-ui";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "sonner";
import { PRIVY_APP_ID, SOLANA_RPC_URL } from "@/shared/lib/constants";

interface WalletProviderProps {
  children: ReactNode;
}

const solanaConnectors = toSolanaWalletConnectors({
  shouldAutoConnect: false,
});

export function WalletProvider({ children }: WalletProviderProps) {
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

  const coreTree = (
    <ConnectionProvider endpoint={SOLANA_RPC_URL}>
      <SolanaWalletProvider wallets={wallets} autoConnect>
        <WalletModalProvider>
          {children}
          <Toaster richColors position="bottom-right" />
        </WalletModalProvider>
      </SolanaWalletProvider>
    </ConnectionProvider>
  );

  return (
    <QueryClientProvider client={queryClient}>
      {PRIVY_APP_ID ? (
        <PrivyProvider
          appId={PRIVY_APP_ID}
          config={{
            loginMethods: ["email", "google", "wallet"],
            appearance: {
              theme: "light",
              accentColor: "#633874",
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
