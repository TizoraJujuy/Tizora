import { BorshAccountsCoder, type Idl } from "@coral-xyz/anchor";
import { clusterApiUrl, Connection, PublicKey, type AccountInfo } from "@solana/web3.js";
import type { z } from "zod";
import generatedIdl from "../../../../blockchain/client/idl/tizora_program.json";
import { ApiError, requestApi } from "@/shared/lib/api";
import type { publishedReport } from "@/shared/lib/reports";

export type PublishedReport = z.infer<typeof publishedReport>;
export type VerificationStatus = "VERIFIED" | "MISMATCH" | "NOT_FOUND" | "RPC_ERROR";

const coder = new BorshAccountsCoder(generatedIdl as Idl);
const encoder = new TextEncoder();
const toHex = (bytes: Iterable<number>) => Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");

type RegistryAccount = { authority: PublicKey; bump: number };
type ReportAccount = {
  campaign_key: number[];
  version: number;
  document_hash: number[];
  publisher: PublicKey;
  bump: number;
};

function decodeAccount<T>(name: string, account: AccountInfo<Buffer>, program: PublicKey): T {
  const discriminator = generatedIdl.accounts.find((entry) => entry.name === name)?.discriminator;
  if (!account.owner.equals(program) || account.executable || !discriminator ||
      account.data.length !== coder.size(name) ||
      !discriminator.every((byte, index) => account.data[index] === byte)) {
    throw new Error("Cuenta incompatible con el IDL de Tizora.");
  }
  return coder.decode<T>(name, account.data);
}

export async function downloadReport(report: PublishedReport) {
  try {
    const response = await requestApi(`/campaigns/${report.campaignId}/reports/${report.version}/document`);
    return response.arrayBuffer();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function verifyReport(report: PublishedReport, campaignId: string, bytes: ArrayBuffer): Promise<VerificationStatus> {
  if (report.campaignId !== campaignId) return "MISMATCH";
  const program = new PublicKey(process.env.NEXT_PUBLIC_TIZORA_PROGRAM_ID || generatedIdl.address);
  const campaignKey = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(campaignId.toLowerCase())));
  const version = new DataView(new ArrayBuffer(4));
  version.setUint32(0, report.version, true);
  const [reportAddress, reportBump] = PublicKey.findProgramAddressSync(
    [encoder.encode("report"), campaignKey, new Uint8Array(version.buffer)],
    program,
  );
  const [registryAddress, registryBump] = PublicKey.findProgramAddressSync([encoder.encode("registry")], program);
  if (program.toBase58() !== report.programId || reportAddress.toBase58() !== report.pda) return "MISMATCH";

  let accounts;
  try {
    const connection = new Connection(process.env.NEXT_PUBLIC_SOLANA_RPC_URL || clusterApiUrl("devnet"), {
      commitment: "confirmed",
      disableRetryOnRateLimit: true,
      fetch: (url, options) => fetch(url, { ...options, signal: AbortSignal.timeout(8000) }),
    });
    accounts = await connection.getMultipleAccountsInfo([reportAddress, registryAddress]);
  } catch {
    return "RPC_ERROR";
  }
  const [reportInfo, registryInfo] = accounts;
  if (!reportInfo || !registryInfo) return "NOT_FOUND";

  try {
    const registry = decodeAccount<RegistryAccount>("Registry", registryInfo, program);
    const entry = decodeAccount<ReportAccount>("Report", reportInfo, program);
    const fileHash = toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)));
    return registry.bump === registryBump &&
      entry.bump === reportBump &&
      registry.authority.equals(entry.publisher) &&
      entry.version === report.version &&
      toHex(entry.campaign_key) === toHex(campaignKey) &&
      toHex(entry.document_hash) === report.hashHex &&
      fileHash === report.hashHex
      ? "VERIFIED"
      : "MISMATCH";
  } catch {
    return "MISMATCH";
  }
}
