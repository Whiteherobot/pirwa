// Prueba de punta a punta en devnet con el cliente real:
// Rosa paga 5,20 en Coral y luego intenta pagar en una tienda no registrada.
// Uso: yarn devnet:probar   (EN_CADENA=1 deja los rechazos como transacciones fallidas en devnet)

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
  rechazosEnCadena: process.env.EN_CADENA === "1",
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
  console.log("Tienda no registrada rechazada:", e.codigo, "·", e.codigoPrograma ?? "", "·", e.message);
  if (e.firma) console.log("Rechazo en el explorador: https://explorer.solana.com/tx/" + e.firma + "?cluster=devnet");
}

// En casa: reparte el Coral en Escuela 2,50 + Salud 1,20 + Comida 1,50
await cliente.reclassify(recibo.id, { escuela: usd(2.5), salud: usd(1.2), comida: usd(1.5) });
const repartido = (await cliente.listRecibos()).find((r) => r.id === recibo.id);
console.log("Repartido:", repartido?.estado, repartido?.splits);

try {
  await cliente.reclassify(recibo.id, { comida: usd(5.2) });
  console.log("ERROR: se repartió dos veces");
  process.exit(1);
} catch (e) {
  if (!(e instanceof ErrorRemesa)) throw e;
  console.log("Segundo reparto rechazado:", e.codigo);
}

// Emergencia de salud: sale de la reserva, no de los bolsillos
const farmacia = devnet.comercios.find((c: { categoria: string }) => c.categoria === "salud");
const emergencia = await cliente.emergencyPay(farmacia.wallet, usd(10));
console.log("Emergencia en", farmacia.nombre, ":", aDolares(emergencia.monto), "USDC · emergencia =", emergencia.emergencia);
try {
  await cliente.emergencyPay(coral.wallet, usd(1));
  console.log("ERROR: emergencia en Coral");
  process.exit(1);
} catch (e) {
  if (!(e instanceof ErrorRemesa)) throw e;
  console.log("Emergencia en Coral rechazada:", e.codigo);
}

const despues = await cliente.getRemesa();
console.log("Reserva de emergencia:", aDolares(despues.emergencia), "USDC");
for (const [b, v] of Object.entries(despues.bolsillos))
  console.log(`  ${b}: gastado ${aDolares(v.gastado)} de ${aDolares(v.limite)}`);
console.log("Total después:", aDolares(despues.total), "USDC");
console.log("Recibos:", (await cliente.listRecibos()).length);
process.exit(0);
