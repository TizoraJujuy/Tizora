"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { LAMPORTS_PER_SOL, PublicKey } from "@solana/web3.js";
import { useQuery } from "@tanstack/react-query";

/**
 * Queries the Devnet SOL balance for the given address or connected wallet adapter.
 */
export function useWalletBalance(overrideAddress?: string | null) {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();

  const targetAddress = overrideAddress || (connected && publicKey ? publicKey.toBase58() : null);

  return useQuery({
    queryKey: ["wallet-balance", targetAddress],
    enabled: Boolean(targetAddress),
    queryFn: async () => {
      if (!targetAddress) return null;
      const lamports = await connection.getBalance(new PublicKey(targetAddress));
      return lamports / LAMPORTS_PER_SOL;
    },
    staleTime: 30_000,
    retry: 1,
  });
}
