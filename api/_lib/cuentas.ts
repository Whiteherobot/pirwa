// Lectura de la cuenta de la sesión y lo que la app necesita saber de ella.

import { Keypair } from "@solana/web3.js";
import { esquema, sql, type Encargo, type Usuario } from "./db.js";
import { descifrarLlave, usuarioDeSesion } from "./seguridad.js";

export async function usuarioActual(req: Request): Promise<Usuario | null> {
  const id = usuarioDeSesion(req);
  if (!id) return null;
  await esquema();
  const filas = (await sql`select * from usuarios where id = ${id}`) as Usuario[];
  return filas[0] ?? null;
}

export const llaveDe = (u: Usuario) => Keypair.fromSecretKey(descifrarLlave(u.llave_cifrada));

/** El encargo de la cuenta: como hijo (lo creó) o como familia (lo aceptó). */
export async function encargoDe(u: Usuario): Promise<Encargo | null> {
  const filas = (u.rol === "envia"
    ? await sql`select * from encargos where hijo_id = ${u.id}`
    : await sql`select * from encargos where familia_id = ${u.id}`) as Encargo[];
  return filas[0] ?? null;
}

/** Lo que ve la app: la cuenta y, si hay, el encargo con las direcciones de los dos lados. */
export async function vistaCuenta(u: Usuario) {
  const e = await encargoDe(u);
  let encargo = null;
  if (e) {
    const [hijo] = (await sql`select nombre, direccion from usuarios where id = ${e.hijo_id}`) as Pick<Usuario, "nombre" | "direccion">[];
    const familia = e.familia_id
      ? ((await sql`select nombre, direccion from usuarios where id = ${e.familia_id}`) as Pick<Usuario, "nombre" | "direccion">[])[0]
      : null;
    encargo = {
      codigo: e.codigo,
      estado: e.estado,
      nombreHijo: hijo.nombre,
      nombreFamilia: familia?.nombre ?? e.nombre_familia,
      hijo: hijo.direccion,
      beneficiario: familia?.direccion ?? null,
    };
  }
  return {
    usuario: { nombre: u.nombre, email: u.email, rol: u.rol, direccion: u.direccion },
    encargo,
  };
}
