// POST /api/cuenta/entrar  { email, clave }

import { esquema, sql, type Usuario } from "../_lib/db.js";
import { claveCorrecta, cookieSesion, cuerpo, fallo, json } from "../_lib/seguridad.js";
import { vistaCuenta } from "../_lib/cuentas.js";

export async function POST(req: Request): Promise<Response> {
  const d = await cuerpo<{ email: string; clave: string }>(req);
  const email = String(d.email ?? "").trim().toLowerCase();
  await esquema();
  const [u] = (await sql`select * from usuarios where email = ${email}`) as Usuario[];
  if (!u || !claveCorrecta(String(d.clave ?? ""), u.clave_hash)) return fallo("Correo o contraseña incorrectos.", 401);
  return json(await vistaCuenta(u), 200, { "Set-Cookie": cookieSesion(u.id) });
}
