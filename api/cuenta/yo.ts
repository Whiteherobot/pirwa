// GET /api/cuenta/yo → la cuenta de la sesión y su encargo (401 si no hay sesión).

import { usuarioActual, vistaCuenta } from "../_lib/cuentas.js";
import { fallo, json } from "../_lib/seguridad.js";

export async function GET(req: Request): Promise<Response> {
  const u = await usuarioActual(req);
  if (!u) return fallo("Sin sesión.", 401);
  return json(await vistaCuenta(u));
}
