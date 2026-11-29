import { clusterApiUrl, PublicKey } from "@solana/web3.js";
import type { SolanaNetwork } from "@/types";

export const SOLANA_NETWORK = (process.env.NEXT_PUBLIC_SOLANA_NETWORK ||
  "devnet") as SolanaNetwork;

export const SOLANA_RPC_URL =
  process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl(SOLANA_NETWORK);

export const PROGRAM_ID_STRING = process.env.NEXT_PUBLIC_PROGRAM_ID || "";

export function getProgramPublicKey(): PublicKey | null {
  if (!PROGRAM_ID_STRING) return null;
  try {
    return new PublicKey(PROGRAM_ID_STRING);
  } catch {
    return null;
  }
}

export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || "Tizora";
export const APP_URL =
  process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
export const PRIVY_APP_ID = process.env.NEXT_PUBLIC_PRIVY_APP_ID || "";

export function getExplorerUrl(
  signature: string,
  type: "tx" | "address" = "tx"
): string {
  const cluster =
    SOLANA_NETWORK === "mainnet-beta" ? "" : `?cluster=${SOLANA_NETWORK}`;
  return `https://explorer.solana.com/${type}/${signature}${cluster}`;
}

export function shortenAddress(address: string, chars = 4): string {
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}...${address.slice(-chars)}`;
}
