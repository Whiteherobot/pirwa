// Prueba de punta a punta en devnet con el cliente real:
// Rosa paga 5,20 en Coral y luego intenta pagar en una tienda no registrada.
// Uso: yarn devnet:probar

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Connection, Keypair } from "@solana/web3.js";
import { billeteraDesdeKeypair, crearClienteReal } from "@remesa/sdk/client";
import { aDolares, ErrorRemesa, usd } from "@remesa/sdk";

const aqui = path.dirname(fileURLToPath(import.meta.url));
const devnet = JSON.parse(fs.readFileSync(path.join(aqui, "../sdk/devnet.json"), "utf8"));
const mama = Keypair.fromSecretKey(
  Uint8Array.from(JSON.parse(fs.readFileSync(path.join(aqui, ".keys/mama.json"), "utf8"))),
);

const cliente = crearClienteReal({
  connection: new Connection(devnet.rpc, "confirmed"),
  billetera: billeteraDesdeKeypair(mama),
  hijo: devnet.hijo,
  beneficiario: devnet.beneficiario,
  mint: devnet.mint,
});

const coral = devnet.comercios.find((c: { nombre: string }) => c.nombre.startsWith("Coral"));
const antes = await cliente.getRemesa();
console.log("Total antes:", aDolares(antes.total), "USDC");

const recibo = await cliente.pay(coral.wallet, usd(5.2));
console.log("Pago hecho:", aDolares(recibo.monto), "USDC en", coral.nombre, "·", recibo.estado);
console.log("Explorador: https://explorer.solana.com/tx/" + recibo.firma + "?cluster=devnet");

try {
  await cliente.pay(devnet.tiendaNoRegistrada.wallet, usd(1));
  console.log("ERROR: la tienda no registrada cobró");
  process.exit(1);
} catch (e) {
  if (!(e instanceof ErrorRemesa)) throw e;
  console.log("Tienda no registrada rechazada:", e.codigo, "·", e.message);
}

const despues = await cliente.getRemesa();
console.log("Total después:", aDolares(despues.total), "USDC");
console.log("Recibos:", (await cliente.listRecibos()).length);
process.exit(0);
