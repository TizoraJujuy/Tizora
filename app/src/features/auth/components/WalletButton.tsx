"use client";

import dynamic from "next/dynamic";

const WalletMultiButtonDynamic = dynamic(
  async () =>
    (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  {
    ssr: false,
    loading: () => (
      <div className="h-10 w-36 animate-pulse rounded-lg bg-muted" />
    ),
  }
);

export function WalletButton() {
  return <WalletMultiButtonDynamic />;
}
