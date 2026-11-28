// POST /api/encargo/aceptar  { codigo }  (la familia) → queda vinculada; falta crearlo en Solana.

import { sql, type Encargo } from "../_lib/db.js";
import { encargoDe, usuarioActual, vistaCuenta } from "../_lib/cuentas.js";
import { cuerpo, fallo, json } from "../_lib/seguridad.js";

export async function POST(req: Request): Promise<Response> {
  const u = await usuarioActual(req);
  if (!u) return fallo("Sin sesión.", 401);
  if (u.rol !== "familia") return fallo("Esta invitación es para la familia que recibe.", 403);
  if (await encargoDe(u)) return fallo("Tu cuenta ya tiene un encargo.", 409);

  const codigo = String((await cuerpo<{ codigo: string }>(req)).codigo ?? "").trim().toUpperCase();
  const [e] = (await sql`select * from encargos where codigo = ${codigo}`) as Encargo[];
  if (!e) return fallo("Esa invitación no existe.", 404);
  if (e.estado !== "invitado") return fallo("Esa invitación ya fue usada.", 409);

  // La condición en el update evita que dos personas acepten la misma invitación a la vez.
  const hecho = await sql`update encargos set familia_id = ${u.id}, estado = 'por_crear'
    where id = ${e.id} and estado = 'invitado' returning id`;
  if (!hecho.length) return fallo("Esa invitación ya fue usada.", 409);
  return json(await vistaCuenta(u));
}
