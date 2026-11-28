// POST /api/encargo/activar  (quien envía) → después de crear la remesa en Solana desde la app,
// el servidor comprueba que la cuenta exista en la cadena y marca el encargo como activo.

import { PublicKey } from "@solana/web3.js";
import { sql, type Usuario } from "../_lib/db.js";
import { encargoDe, usuarioActual, vistaCuenta } from "../_lib/cuentas.js";
import { fallo, json } from "../_lib/seguridad.js";
import { conexion, PROGRAM_ID } from "../_lib/solana.js";

export async function POST(req: Request): Promise<Response> {
  const u = await usuarioActual(req);
  if (!u) return fallo("Sin sesión.", 401);
  const e = await encargoDe(u);
  if (!e || u.rol !== "envia") return fallo("No tienes un encargo por crear.", 404);
  if (e.estado === "activo") return json(await vistaCuenta(u));
  if (e.estado !== "por_crear" || !e.familia_id) return fallo("Tu familia todavía no aceptó la invitación.", 409);

  const [familia] = (await sql`select direccion from usuarios where id = ${e.familia_id}`) as Pick<Usuario, "direccion">[];
  const [remesa] = PublicKey.findProgramAddressSync(
    [Buffer.from("remesa"), new PublicKey(u.direccion).toBuffer(), new PublicKey(familia.direccion).toBuffer()],
    PROGRAM_ID,
  );
  if (!(await conexion.getAccountInfo(remesa))) return fallo("La remesa todavía no aparece en Solana.", 409);
  await sql`update encargos set estado = 'activo' where id = ${e.id}`;
  return json(await vistaCuenta(u));
}
