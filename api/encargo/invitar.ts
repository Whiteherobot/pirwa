// POST /api/encargo/invitar  { nombreFamilia }  (quien envía)
// Crea (o actualiza mientras nadie la acepte) la invitación para su familia. Devuelve el código.

import { randomBytes } from "node:crypto";
import { sql } from "../_lib/db.js";
import { encargoDe, usuarioActual, vistaCuenta } from "../_lib/cuentas.js";
import { cuerpo, fallo, json } from "../_lib/seguridad.js";

const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // sin 0/O ni 1/I: se dicta fácil
const nuevoCodigo = () => Array.from(randomBytes(8), (b) => ALFABETO[b % ALFABETO.length]).join("");

export async function POST(req: Request): Promise<Response> {
  const u = await usuarioActual(req);
  if (!u) return fallo("Sin sesión.", 401);
  if (u.rol !== "envia") return fallo("Solo quien envía puede invitar.", 403);
  const nombre = String((await cuerpo<{ nombreFamilia: string }>(req)).nombreFamilia ?? "").trim();
  if (nombre.length < 2) return fallo("Escribe el nombre de tu familiar.");

  const e = await encargoDe(u);
  if (e && e.estado !== "invitado") return fallo("Ya tienes un encargo con tu familia.", 409);
  if (e) await sql`update encargos set nombre_familia = ${nombre} where id = ${e.id}`;
  else await sql`insert into encargos (codigo, hijo_id, nombre_familia) values (${nuevoCodigo()}, ${u.id}, ${nombre})`;
  return json(await vistaCuenta(u));
}
