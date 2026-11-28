"use client";

import { useMemo } from "react";
import { AnchorProvider, Program, type Idl } from "@coral-xyz/anchor";
import {
  useAnchorWallet,
  useConnection,
} from "@solana/wallet-adapter-react";
import idl from "@/shared/lib/idl.json";
import { getProgramPublicKey } from "@/shared/lib/constants";

export function useProgram() {
  const { connection } = useConnection();
  const wallet = useAnchorWallet();
  const programId = getProgramPublicKey();

  const provider = useMemo(() => {
    if (!wallet) return null;
    return new AnchorProvider(connection, wallet, {
      commitment: "confirmed",
    });
  }, [connection, wallet]);

  const program = useMemo(() => {
    if (!provider || !programId) return null;
    try {
      const idlWithAddress = {
        ...(idl as Record<string, unknown>),
        address: programId.toBase58(),
      } as Idl;
      return new Program(idlWithAddress, provider);
    } catch {
      return null;
    }
  }, [provider, programId]);

  return {
    program,
    provider,
    programId,
    isReady: Boolean(program),
  };
}
