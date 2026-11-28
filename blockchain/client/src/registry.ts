import { createHash } from "node:crypto";
import { readFile, realpath } from "node:fs/promises";
import { sep } from "node:path";
import { fileURLToPath } from "node:url";
import { AnchorProvider, Program, Wallet } from "@anchor-lang/core";
import type { IdlAccounts } from "@anchor-lang/core";
import { Connection, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import type { TransactionInstruction } from "@solana/web3.js";
import idl from "../idl/tizora_program.json" with { type: "json" };
import type { TizoraProgram } from "../idl/tizora_program.ts";

const commitment = "confirmed";
const devnetGenesis = "EtWTRABZaYq6iMfeYKouRu166VU2xqa1wcaWoxPkrZBG";
const loader = new PublicKey("BPFLoaderUpgradeab1e11111111111111111111111");
const uuidFormat = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const localTest = process.env.TIZORA_LOCAL_TEST === "1";
const rpcUrl = localTest
  ? "http://127.0.0.1:8899"
  : process.env.SOLANA_RPC_URL || "https://api.devnet.solana.com";

type RegistryProgram = Program<TizoraProgram>;
type Registry = IdlAccounts<TizoraProgram>["registry"];
type Report = IdlAccounts<TizoraProgram>["report"];

async function openProgram(): Promise<{ program: RegistryProgram; authority: PublicKey }> {
  if (!localTest &&
      (new URL(rpcUrl).protocol !== "https:" || process.env.TIZORA_PROGRAM_ID !== idl.address)) {
    throw new Error("Configurá el RPC HTTPS y TIZORA_PROGRAM_ID con el IDL de Devnet.");
  }

  const connection = new Connection(rpcUrl, commitment);
  if (!localTest && await connection.getGenesisHash() !== devnetGenesis) {
    throw new Error("El RPC configurado no corresponde a Solana Devnet.");
  }

  const keypairPath = process.env.TIZORA_AUTHORITY_KEYPAIR_PATH;
  if (!keypairPath) {
    throw new Error("Configurá TIZORA_AUTHORITY_KEYPAIR_PATH.");
  }
  const authorityPath = await realpath(keypairPath);
  const repository = await realpath(fileURLToPath(new URL("../../../", import.meta.url)));
  if (authorityPath.startsWith(repository + sep)) {
    throw new Error("El archivo de firma debe estar fuera del repositorio.");
  }

  let authority: Keypair;
  try {
    const bytes: number[] = JSON.parse(await readFile(authorityPath, "utf8"));
    if (!Array.isArray(bytes) || !bytes.every(byte => Number.isInteger(byte) && byte >= 0 && byte <= 255)) {
      throw new Error("Formato inválido");
    }
    authority = Keypair.fromSecretKey(Uint8Array.from(bytes));
  } catch {
    throw new Error("No se pudo cargar la clave de TIZORA_AUTHORITY_KEYPAIR_PATH.");
  }

  const provider = new AnchorProvider(connection, new Wallet(authority), {
    commitment,
    preflightCommitment: commitment,
  });
  return { program: new Program(idl as TizoraProgram, provider), authority: authority.publicKey };
}

function registryAddress(programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync([Buffer.from("registry")], programId)[0];
}

async function readAccount(program: RegistryProgram, address: PublicKey): Promise<Buffer | null> {
  const account = await program.provider.connection.getAccountInfo(address, commitment);
  if (!account) {
    return null;
  }
  if (!account.owner.equals(program.programId)) {
    throw new Error("La cuenta derivada tiene un propietario inesperado.");
  }
  return account.data;
}

async function initialize(program: RegistryProgram, authority: PublicKey): Promise<void> {
  const registry = registryAddress(program.programId);
  const stored = await readAccount(program, registry);
  if (stored) {
    const { authority: publisher } = program.coder.accounts.decode<Registry>("registry", stored);
    if (!publisher.equals(authority)) {
      throw new Error("El registro existente pertenece a otra autoridad.");
    }
    console.log(JSON.stringify({ registry, authority, alreadyInitialized: true }));
    return;
  }
  const [programData] = PublicKey.findProgramAddressSync([program.programId.toBuffer()], loader);
  const signature = await program.methods.initializeRegistry()
    .accountsStrict({
      authority,
      program: program.programId,
      programData,
      registry,
      systemProgram: SystemProgram.programId,
    })
    .rpc();
  console.log(JSON.stringify({ registry, authority, signature }));
}

async function recoverSignature(
  connection: Connection,
  address: PublicKey,
  expected: TransactionInstruction,
): Promise<string> {
  let before: string | undefined;
  for (;;) {
    const entries = await connection.getSignaturesForAddress(address, { before, limit: 20 }, commitment);
    for (const entry of entries) {
      if (entry.err !== null) {
        continue;
      }
      const tx = await connection.getTransaction(entry.signature, {
        commitment,
        maxSupportedTransactionVersion: 0,
      });
      if (!tx?.meta || tx.meta.err !== null) {
        continue;
      }
      const message = tx.transaction.message;
      const keys = message.getAccountKeys({ accountKeysFromLookups: tx.meta.loadedAddresses });
      const matched = message.compiledInstructions.some(instruction =>
        keys.get(instruction.programIdIndex)?.equals(expected.programId) &&
        Buffer.from(instruction.data).equals(expected.data) &&
        instruction.accountKeyIndexes.length === expected.keys.length &&
        expected.keys.every(({ pubkey, isSigner }, index) => {
          const keyIndex = instruction.accountKeyIndexes[index];
          return keys.get(keyIndex)?.equals(pubkey) && (!isSigner || message.isAccountSigner(keyIndex));
        }),
      );
      if (matched) {
        return entry.signature;
      }
    }
    if (entries.length < 20) {
      throw new Error("La cuenta existe, pero el RPC no devolvió una firma de publicación comprobable.");
    }
    before = entries[entries.length - 1].signature;
  }
}

async function publish(
  program: RegistryProgram,
  authority: PublicKey,
  campaignId: string,
  versionText: string,
  documentPath: string,
): Promise<void> {
  const version = Number(versionText);
  if (!uuidFormat.test(campaignId) || !/^[1-9][0-9]*$/.test(versionText) || version > 0xffffffff) {
    throw new Error("Usá un UUID canónico y una versión entre 1 y 4294967295.");
  }

  const document = await readFile(documentPath);
  let metadata: { campaignId?: string; version?: number } | null;
  try {
    metadata = JSON.parse(document.toString("utf8"));
  } catch {
    throw new Error("El documento debe ser JSON UTF-8 válido.");
  }
  if (metadata?.campaignId !== campaignId || metadata?.version !== version) {
    throw new Error("La campaña y versión deben coincidir con el JSON de la rendición.");
  }

  const campaignKey = createHash("sha256").update(campaignId, "utf8").digest();
  const documentHash = createHash("sha256").update(document).digest();
  const versionBytes = Buffer.alloc(4);
  versionBytes.writeUInt32LE(version);
  const [report, bump] = PublicKey.findProgramAddressSync(
    [Buffer.from("report"), campaignKey, versionBytes],
    program.programId,
  );

  const method = program.methods.publishReport([...campaignKey], version, [...documentHash])
    .accountsStrict({
      authority,
      registry: registryAddress(program.programId),
      report,
      systemProgram: SystemProgram.programId,
    });
  const initial = await readAccount(program, report);
  let signature: string | undefined;
  if (!initial) {
    try {
      signature = await method.rpc();
    } catch (error) {
      if (!await readAccount(program, report)) {
        throw error;
      }
    }
  }

  const stored = initial ?? await readAccount(program, report);
  if (!stored) {
    throw new Error("La cuenta aún no está visible con compromiso confirmed. Reintentá el comando.");
  }
  const account = program.coder.accounts.decode<Report>("report", stored);
  if (!Buffer.from(account.campaignKey).equals(campaignKey) ||
      !Buffer.from(account.documentHash).equals(documentHash) ||
      account.version !== version || account.bump !== bump || !account.publisher.equals(authority)) {
    throw new Error("La cuenta publicada difiere del documento, campaña, versión o autoridad.");
  }

  signature ??= await recoverSignature(program.provider.connection, report, await method.instruction());
  console.log(JSON.stringify({
    cluster: localTest ? "localnet" : "devnet",
    campaignId,
    version,
    hashHex: documentHash.toString("hex"),
    programId: program.programId,
    pda: report,
    signature,
    explorer: localTest ? undefined : `https://explorer.solana.com/tx/${signature}?cluster=devnet`,
  }));
}

try {
  const [command, ...args] = process.argv.slice(2);
  if (!(command === "initialize" && args.length === 0 || command === "publish" && args.length === 3)) {
    throw new Error("Uso: npm run registry -- initialize | publish <uuid> <versión> <archivo.json>");
  }
  const { program, authority } = await openProgram();
  if (command === "initialize") {
    await initialize(program, authority);
  } else {
    await publish(program, authority, args[0], args[1], args[2]);
  }
} catch (error) {
  const message = error instanceof Error ? error.message : "Falló la operación.";
  console.error(message.replaceAll(rpcUrl, "[RPC]"));
  process.exitCode = 1;
}
