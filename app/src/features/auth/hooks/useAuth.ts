"use client";

import { useWallet } from "@solana/wallet-adapter-react";
import { shortenAddress } from "@/shared/lib/constants";

export function useAuth() {
  const { publicKey, connected, connecting, disconnecting, disconnect } =
    useWallet();

  return {
    publicKey,
    address: publicKey?.toBase58() ?? null,
    shortAddress: publicKey ? shortenAddress(publicKey.toBase58()) : null,
    isConnected: connected,
    isConnecting: connecting,
    isDisconnecting: disconnecting,
    disconnect,
  };
}
