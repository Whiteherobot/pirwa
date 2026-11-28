// POST /api/cuenta/salir

import { cookieSalir, json } from "../_lib/seguridad.js";

export async function POST(): Promise<Response> {
  return json({ ok: true }, 200, { "Set-Cookie": cookieSalir() });
}
