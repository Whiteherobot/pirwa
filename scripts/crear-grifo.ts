// Crea (o reutiliza) la billetera "grifo" que fondea las cuentas nuevas de la app:
// SOL para comisiones y USDC de prueba para quien envía. NO es la llave del programa.
// Uso: yarn workspace @remesa/scripts tsx crear-grifo.ts   (paga con ~/.config/solana/id.json)

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Connection, Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram, Transaction, sendAndConfirmTransaction } from "@solana/web3.js";
import { getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import { DEVNET, usd } from "@remesa/sdk";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const archivo = path.join(aqui, ".keys", "grifo.json");
const connection = new Connection(process.env.RPC_URL ?? "https://api.devnet.solana.com", "confirmed");
const leer = (f: string) => Keypair.fromSecretKey(Uint8Array.from(JSON.parse(fs.readFileSync(f, "utf8"))));
const pagador = leer(path.join(os.homedir(), ".config/solana/id.json"));

let grifo: Keypair;
if (fs.existsSync(archivo)) grifo = leer(archivo);
else {
  grifo = Keypair.generate();
  fs.mkdirSync(path.dirname(archivo), { recursive: true });
  fs.writeFileSync(archivo, JSON.stringify(Array.from(grifo.secretKey)), { mode: 0o600 });
}
console.log("Grifo:", grifo.publicKey.toBase58());

const SOL = Number(process.env.SOL ?? 1.5);
const falta = Math.round(SOL * LAMPORTS_PER_SOL) - (await connection.getBalance(grifo.publicKey));
if (falta > 0) {
  await sendAndConfirmTransaction(connection, new Transaction().add(SystemProgram.transfer({ fromPubkey: pagador.publicKey, toPubkey: grifo.publicKey, lamports: falta })), [pagador]);
}
const mint = new PublicKey(DEVNET.mint);
const ata = await getOrCreateAssociatedTokenAccount(connection, pagador, mint, grifo.publicKey);
const saldo = BigInt((await connection.getTokenAccountBalance(ata.address)).value.amount);
if (saldo < usd(50_000)) await mintTo(connection, pagador, mint, ata.address, pagador, usd(100_000));
console.log("SOL:", (await connection.getBalance(grifo.publicKey)) / LAMPORTS_PER_SOL, "· USDC:", (await connection.getTokenAccountBalance(ata.address)).value.uiAmountString);
