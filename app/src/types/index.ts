export type SolanaNetwork = "mainnet-beta" | "devnet" | "testnet";

export interface TxHistoryItem {
  signature: string;
  slot: number;
  blockTime: number | null | undefined;
  err: unknown;
  memo: string | null;
}
