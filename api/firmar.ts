// POST /api/firmar  { tx: base64 } → { tx: base64 firmada }
// La app arma la transacción con el sdk de siempre y el servidor la firma con la llave de la
// cuenta de la sesión. Solo firma instrucciones de nuestro programa (ver _lib/solana.ts).

import { usuarioActual, llaveDe } from "./_lib/cuentas.js";
import { cuerpo, fallo, json } from "./_lib/seguridad.js";
import { asegurarComisiones, conexion, firmarTransaccion } from "./_lib/solana.js";

export async function POST(req: Request): Promise<Response> {
  const u = await usuarioActual(req);
  if (!u) return fallo("Sin sesión.", 401);
  const { tx } = await cuerpo<{ tx: string }>(req);
  if (typeof tx !== "string" || !tx) return fallo("Falta la transacción.");
  const llave = llaveDe(u);
  try {
    await asegurarComisiones(llave.publicKey).catch((e) => console.error("comisiones", e));
    // Sin SOL la red descarta la transacción en silencio y la app solo ve "sin conexión".
    if ((await conexion.getBalance(llave.publicKey)) < 10_000) {
      return fallo("insufficient funds: la cuenta no tiene SOL para la comisión y el grifo de prueba está vacío.", 503);
    }
    return json({ tx: firmarTransaccion(tx, llave) });
  } catch (e) {
    return fallo(e instanceof Error ? e.message : "No se pudo firmar.", 400);
  }
}
