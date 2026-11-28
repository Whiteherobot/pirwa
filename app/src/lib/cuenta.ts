// Cliente de la API de cuentas (/api/cuenta/*, /api/encargo/*). La sesión vive en una
// cookie httpOnly: el navegador la manda solo, la app nunca la ve.

export type RolCuenta = "envia" | "familia";

export interface VistaCuenta {
  usuario: { nombre: string; email: string; rol: RolCuenta; direccion: string };
  encargo: {
    codigo: string;
    estado: "invitado" | "por_crear" | "activo";
    nombreHijo: string;
    nombreFamilia: string;
    hijo: string;
    beneficiario: string | null;
  } | null;
}

export interface Invitacion {
  codigo: string;
  estado: "invitado" | "por_crear" | "activo";
  nombreHijo: string;
  nombreFamilia: string;
}

async function pedir<T>(ruta: string, datos?: unknown): Promise<T> {
  const r = await fetch(`/api/${ruta}`, {
    method: datos === undefined ? "GET" : "POST",
    headers: datos === undefined ? undefined : { "Content-Type": "application/json" },
    body: datos === undefined ? undefined : JSON.stringify(datos),
    credentials: "same-origin",
  });
  const cuerpo = (await r.json().catch(() => ({}))) as T & { error?: string };
  if (!r.ok) throw Object.assign(new Error(cuerpo.error ?? `Error ${r.status}`), { estado: r.status });
  return cuerpo;
}

/** La cuenta de la sesión, o null si no hay sesión. */
export async function leerCuenta(): Promise<VistaCuenta | null> {
  try {
    return await pedir<VistaCuenta>("cuenta/yo");
  } catch (e) {
    if ((e as { estado?: number }).estado === 401) return null;
    throw e;
  }
}

export const registrar = (d: { nombre: string; email: string; clave: string; rol: RolCuenta }) => pedir<VistaCuenta>("cuenta/registro", d);
export const entrarCuenta = (email: string, clave: string) => pedir<VistaCuenta>("cuenta/entrar", { email, clave });
export const salirCuenta = () => pedir<{ ok: true }>("cuenta/salir", {});
export const invitarFamilia = (nombreFamilia: string) => pedir<VistaCuenta>("encargo/invitar", { nombreFamilia });
export const verInvitacion = (codigo: string) => pedir<Invitacion>(`encargo/invitacion?c=${encodeURIComponent(codigo)}`);
export const aceptarInvitacion = (codigo: string) => pedir<VistaCuenta>("encargo/aceptar", { codigo });
export const asegurarFondos = () => pedir<{ ok: true }>("cuenta/fondos", {});
export const activarEncargo = () => pedir<VistaCuenta>("encargo/activar", {});

/** Link que abre la invitación en el celular de la familia. */
export const linkInvitacion = (codigo: string) => `${window.location.origin}/i/${codigo}`;
