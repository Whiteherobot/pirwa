// Lado Solana del servidor: el grifo de prueba y la firma de transacciones.
// El servidor solo firma transacciones que llaman a nuestro programa (y ComputeBudget).

import {
  ComputeBudgetProgram,
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  VersionedTransaction,
} from "@solana/web3.js";
import { createAssociatedTokenAccountIdempotentInstruction, createTransferCheckedInstruction, getAssociatedTokenAddressSync } from "@solana/spl-token";

export const PROGRAM_ID = new PublicKey("DvBiRTrsjyuRaiHPrfiSyJQS64qjNDVPu3Zef16xH9BL");
export const MINT = new PublicKey("Cpubacg4MnBiWsDXFN6woF8zcoz1gtU1WHk7eCQ7Vtcz");
export const conexion = new Connection(process.env.RPC_URL ?? "https://api.devnet.solana.com", "confirmed");

const PERMITIDOS = new Set([PROGRAM_ID.toBase58(), ComputeBudgetProgram.programId.toBase58()]);

function grifo(): Keypair {
  const s = process.env.GRIFO_SECRET;
  if (!s) throw new Error("Falta GRIFO_SECRET.");
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(s)));
}

/** Da SOL (para comisiones) y, si se pide, USDC de prueba a una cuenta nueva. */
export async function fondear(destino: PublicKey, sol: number, usdc: bigint): Promise<string> {
  const g = grifo();
  // Sin SOL el grifo no puede ni pagar la comisión: mejor un mensaje claro que un fallo raro.
  if ((await conexion.getBalance(g.publicKey)) < Math.round(sol * LAMPORTS_PER_SOL) + 0.003 * LAMPORTS_PER_SOL) {
    throw new Error(`El grifo de prueba se quedó sin SOL (${g.publicKey.toBase58()}).`);
  }
  const tx = new Transaction();
  if (sol > 0) tx.add(SystemProgram.transfer({ fromPubkey: g.publicKey, toPubkey: destino, lamports: Math.round(sol * LAMPORTS_PER_SOL) }));
  if (usdc > 0n) {
    const origen = getAssociatedTokenAddressSync(MINT, g.publicKey);
    const ata = getAssociatedTokenAddressSync(MINT, destino);
    tx.add(createAssociatedTokenAccountIdempotentInstruction(g.publicKey, ata, destino, MINT));
    tx.add(createTransferCheckedInstruction(origen, MINT, ata, g.publicKey, usdc, 6));
  }
  const { blockhash, lastValidBlockHeight } = await conexion.getLatestBlockhash("confirmed");
  tx.feePayer = g.publicKey;
  tx.recentBlockhash = blockhash;
  tx.sign(g);
  const firma = await conexion.sendRawTransaction(tx.serialize());
  await conexion.confirmTransaction({ signature: firma, blockhash, lastValidBlockHeight }, "confirmed");
  return firma;
}

/** Si a la cuenta casi no le queda SOL para comisiones, el grifo le da un poco más. */
export async function asegurarComisiones(dueno: PublicKey): Promise<void> {
  if ((await conexion.getBalance(dueno)) < 0.01 * LAMPORTS_PER_SOL) await fondear(dueno, 0.02, 0n);
}

/** Si la cuenta no tiene `minimo` USDC de prueba (o ni siquiera su cuenta de USDC), el grifo le da 500. */
export async function asegurarUsdc(dueno: PublicKey, minimo: bigint): Promise<void> {
  const ata = getAssociatedTokenAddressSync(MINT, dueno);
  const saldo = await conexion
    .getTokenAccountBalance(ata)
    .then((r) => BigInt(r.value.amount))
    .catch(() => 0n);
  if (saldo < minimo) await fondear(dueno, 0, 500_000_000n);
}

/**
 * Firma con `llave` una transacción armada por la app (base64). Rechaza cualquier
 * instrucción que no sea de nuestro programa o de ComputeBudget.
 */
export function firmarTransaccion(base64: string, llave: Keypair): string {
  const bytes = Buffer.from(base64, "base64");
  let programas: string[];
  let firmada: Uint8Array;
  // Las transacciones versionadas empiezan con el bit 0x80 en el primer byte del mensaje;
  // la forma segura es intentar la legacy primero (lo que arma Anchor) y luego la versionada.
  try {
    const tx = Transaction.from(bytes);
    programas = tx.instructions.map((i) => i.programId.toBase58());
    const firmantes = tx.instructions.flatMap((i) => i.keys.filter((k) => k.isSigner).map((k) => k.pubkey.toBase58()));
    if (!firmantes.includes(llave.publicKey.toBase58()) && tx.feePayer?.toBase58() !== llave.publicKey.toBase58()) {
      throw new Error("La transacción no pide la firma de esta cuenta.");
    }
    validar(programas);
    tx.partialSign(llave);
    firmada = tx.serialize({ requireAllSignatures: false, verifySignatures: false });
  } catch (e) {
    if (e instanceof Error && /no pide la firma|no permitido/.test(e.message)) throw e;
    const vtx = VersionedTransaction.deserialize(bytes);
    const claves = vtx.message.staticAccountKeys;
    programas = vtx.message.compiledInstructions.map((i) => claves[i.programIdIndex].toBase58());
    validar(programas);
    vtx.sign([llave]);
    firmada = vtx.serialize();
  }
  return Buffer.from(firmada).toString("base64");
}

function validar(programas: string[]) {
  if (!programas.length) throw new Error("Transacción vacía.");
  for (const p of programas) if (!PERMITIDOS.has(p)) throw new Error(`Programa no permitido: ${p}`);
}
