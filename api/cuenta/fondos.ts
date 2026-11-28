// POST /api/cuenta/fondos  (quien envía) → antes de la primera recarga, se asegura de que la
// cuenta tenga SOL para comisiones y USDC de prueba. Cubre el caso en que el grifo falló al registrarse.

import { usuarioActual } from "../_lib/cuentas.js";
import { fallo, json } from "../_lib/seguridad.js";
import { asegurarComisiones, asegurarUsdc } from "../_lib/solana.js";
import { PublicKey } from "@solana/web3.js";

export async function POST(req: Request): Promise<Response> {
  const u = await usuarioActual(req);
  if (!u) return fallo("Sin sesión.", 401);
  if (u.rol !== "envia") return fallo("Solo quien envía recarga.", 403);
  const dueno = new PublicKey(u.direccion);
  try {
    await asegurarComisiones(dueno);
    await asegurarUsdc(dueno, 380_000_000n);
    return json({ ok: true });
  } catch (e) {
    console.error("fondos", e);
    return fallo(e instanceof Error ? e.message : "No se pudo fondear la cuenta.", 503);
  }
}
