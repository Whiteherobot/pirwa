// Prueba local de punta a punta de las cuentas contra Neon y devnet (no es una ruta: empieza con _).
// Uso (desde la raíz): npx tsx --env-file=.env.local --env-file=scripts/.keys/servidor.env api/_probar.ts

import fs from "node:fs";
import { Connection, Keypair, PublicKey, SystemProgram, Transaction } from "@solana/web3.js";
import { crearClienteReal, DEVNET, usd, type Billetera } from "@remesa/sdk";

process.env.GRIFO_SECRET ??= fs.readFileSync("scripts/.keys/grifo.secret", "utf8").trim();

const { POST: registro } = await import("./cuenta/registro.ts");
const { POST: invitar } = await import("./encargo/invitar.ts");
const { POST: aceptar } = await import("./encargo/aceptar.ts");
const { POST: activar } = await import("./encargo/activar.ts");
const { POST: firmar } = await import("./firmar.ts");

const pedir = (ruta: string, datos: unknown, cookie?: string) =>
  new Request(`http://local/api${ruta}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(cookie ? { cookie } : {}) },
    body: JSON.stringify(datos),
  });
const galleta = (r: Response) => (r.headers.get("set-cookie") ?? "").split(";")[0];
async function ok(nombre: string, r: Response) {
  const datos = await r.json();
  console.log(nombre, r.status, r.ok ? "" : JSON.stringify(datos));
  if (!r.ok) process.exit(1);
  return datos;
}

/** La misma billetera remota de la app, pero llamando al handler en proceso. */
const remota = (direccion: string, cookie: string): Billetera => ({
  publicKey: direccion,
  async signTransaction<T>(tx: T): Promise<T> {
    const b64 = (tx as Transaction).serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64");
    const r = await firmar(pedir("/firmar", { tx: b64 }, cookie));
    const d = await r.json();
    if (!r.ok) throw new Error(d.error);
    return Transaction.from(Buffer.from(d.tx, "base64")) as T;
  },
});

const connection = new Connection("https://api.devnet.solana.com", "confirmed");
const n = Date.now();
const rD = await registro(pedir("/cuenta/registro", { nombre: "Diego", email: `diego+${n}@prueba.ec`, clave: "secreto1", rol: "envia" }));
const cD = galleta(rD);
const diego = (await ok("registro diego", rD)).usuario.direccion;
const { encargo } = await ok("invitar", await invitar(pedir("/encargo/invitar", { nombreFamilia: "Rosa" }, cD)));
const rR = await registro(pedir("/cuenta/registro", { nombre: "Rosa", email: `rosa+${n}@prueba.ec`, clave: "secreto2", rol: "familia" }));
const cR = galleta(rR);
const rosa = (await ok("registro rosa", rR)).usuario.direccion;
await ok("aceptar", await aceptar(pedir("/encargo/aceptar", { codigo: encargo.codigo }, cR)));

const comun = { connection, hijo: diego, beneficiario: rosa, mint: DEVNET.mint, rechazosEnCadena: true };
const clienteDiego = crearClienteReal({ ...comun, billetera: remota(diego, cD) });
const clienteRosa = crearClienteReal({ ...comun, billetera: remota(rosa, cR) });

console.log("crearRemesa", await clienteDiego.crearRemesa({ salud: usd(60), escuela: usd(80), comida: usd(100), libre: usd(40) }, usd(100)));
console.log("fund", await clienteDiego.fund(usd(380)));
await ok("activar", await activar(pedir("/encargo/activar", {}, cD)));
const farmacia = DEVNET.comercios.find((c) => c.categoria === "salud")!.wallet;
const recibo = await clienteRosa.pay(farmacia, usd(12));
console.log("pay", recibo.id, recibo.firma);
console.log("reclassify", await clienteRosa.reclassify(recibo.id, { salud: usd(12) }));
const r = await clienteRosa.getRemesa();
console.log("bóveda:", Number(r.total) / 1e6, "· salud gastado:", Number(r.bolsillos.salud.gastado) / 1e6);

// Y el servidor sigue negándose a firmar algo que no es del programa.
const tx = new Transaction().add(SystemProgram.transfer({ fromPubkey: new PublicKey(rosa), toPubkey: Keypair.generate().publicKey, lamports: 1000 }));
tx.feePayer = new PublicKey(rosa);
tx.recentBlockhash = (await connection.getLatestBlockhash()).blockhash;
const neg = await firmar(pedir("/firmar", { tx: tx.serialize({ requireAllSignatures: false, verifySignatures: false }).toString("base64") }, cR));
console.log("firmar transferencia ajena:", neg.status, (await neg.json()).error);
