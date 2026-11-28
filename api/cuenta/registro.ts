// POST /api/cuenta/registro  { nombre, email, clave, rol: "envia" | "familia" }
// Crea la cuenta con su billetera de Solana (la llave queda cifrada en la base),
// la fondea con el grifo de prueba y abre la sesión.

import { Keypair } from "@solana/web3.js";
import { esquema, sql, type Usuario } from "../_lib/db.js";
import { cifrarLlave, cookieSesion, cuerpo, fallo, hashClave, json } from "../_lib/seguridad.js";
import { fondear } from "../_lib/solana.js";
import { vistaCuenta } from "../_lib/cuentas.js";

interface Datos {
  nombre: string;
  email: string;
  clave: string;
  rol: "envia" | "familia";
}

export async function POST(req: Request): Promise<Response> {
  const d = await cuerpo<Datos>(req);
  const nombre = String(d.nombre ?? "").trim();
  const email = String(d.email ?? "").trim().toLowerCase();
  const clave = String(d.clave ?? "");
  if (nombre.length < 2) return fallo("Escribe tu nombre.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fallo("Ese correo no parece válido.");
  if (clave.length < 6) return fallo("La contraseña necesita al menos 6 caracteres.");
  if (d.rol !== "envia" && d.rol !== "familia") return fallo("Elige si envías o recibes.");

  await esquema();
  const existe = await sql`select 1 from usuarios where email = ${email}`;
  if (existe.length) return fallo("Ya hay una cuenta con ese correo. Entra con tu contraseña.", 409);

  const llave = Keypair.generate();
  const [u] = (await sql`
    insert into usuarios (email, nombre, rol, clave_hash, direccion, llave_cifrada)
    values (${email}, ${nombre}, ${d.rol}, ${hashClave(clave)}, ${llave.publicKey.toBase58()}, ${cifrarLlave(llave.secretKey)})
    returning *`) as Usuario[];

  // Red de prueba: quien envía recibe 500 USDC de prueba; los dos, SOL para comisiones.
  try {
    await fondear(llave.publicKey, 0.05, d.rol === "envia" ? 500_000_000n : 0n);
  } catch (e) {
    console.error("grifo", e);
  }

  return json(await vistaCuenta(u), 201, { "Set-Cookie": cookieSesion(u.id) });
}
