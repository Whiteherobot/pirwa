// GET /api/encargo/invitacion?c=<código>  (pública) → quién invita y a quién.

import { esquema, sql } from "../_lib/db.js";
import { fallo, json } from "../_lib/seguridad.js";

export async function GET(req: Request): Promise<Response> {
  const codigo = (new URL(req.url).searchParams.get("c") ?? "").trim().toUpperCase();
  if (!codigo) return fallo("Falta el código.");
  await esquema();
  const [fila] = (await sql`
    select e.estado, e.nombre_familia, u.nombre as nombre_hijo
    from encargos e join usuarios u on u.id = e.hijo_id
    where e.codigo = ${codigo}`) as { estado: string; nombre_familia: string; nombre_hijo: string }[];
  if (!fila) return fallo("Esa invitación no existe.", 404);
  return json({ codigo, estado: fila.estado, nombreHijo: fila.nombre_hijo, nombreFamilia: fila.nombre_familia });
}
