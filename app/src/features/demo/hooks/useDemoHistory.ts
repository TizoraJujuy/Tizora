"use client";

import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useQuery } from "@tanstack/react-query";
import type { TxHistoryItem } from "@/types";

export function useDemoHistory(limit = 10) {
  const { connection } = useConnection();
  const { publicKey } = useWallet();

  return useQuery<TxHistoryItem[]>({
    queryKey: ["tx-history", publicKey?.toBase58(), limit],
    enabled: Boolean(publicKey),
    queryFn: async () => {
      if (!publicKey) return [];
      const signatures = await connection.getSignaturesForAddress(publicKey, {
        limit,
      });
      return signatures.map((s) => ({
        signature: s.signature,
        slot: s.slot,
        blockTime: s.blockTime,
        err: s.err,
        memo: s.memo,
      }));
    },
  });
}
