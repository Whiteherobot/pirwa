// Da USDC de prueba a cualquier wallet (por ejemplo la que crea Pollar al entrar con Google).
// Uso: yarn devnet:usdc <direccion> <monto>

import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Connection, Keypair, PublicKey } from "@solana/web3.js";
import { getOrCreateAssociatedTokenAccount, mintTo } from "@solana/spl-token";
import { usd } from "@remesa/sdk";

const [direccion, monto] = process.argv.slice(2);
if (!direccion || !monto) {
  console.error("Uso: yarn devnet:usdc <direccion> <monto>");
  process.exit(1);
}

const aqui = path.dirname(fileURLToPath(import.meta.url));
const devnet = JSON.parse(fs.readFileSync(path.join(aqui, "../sdk/devnet.json"), "utf8"));
const connection = new Connection(devnet.rpc, "confirmed");
const pagador = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(fs.readFileSync(path.join(os.homedir(), ".config/solana/id.json"), "utf8"))),
);
const mint = new PublicKey(devnet.mint);

const cuenta = await getOrCreateAssociatedTokenAccount(connection, pagador, mint, new PublicKey(direccion));
await mintTo(connection, pagador, mint, cuenta.address, pagador, usd(Number(monto)));
console.log(`Listo: ${monto} USDC de prueba para ${direccion}`);
