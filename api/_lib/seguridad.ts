// Contraseñas (scrypt), sesión en cookie firmada (HMAC) y llaves cifradas (AES-256-GCM).
// Todo con node:crypto, sin dependencias.

import { createCipheriv, createDecipheriv, createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

function secreto(nombre: "SESION_SECRET" | "CLAVES_SECRET"): Buffer {
  const v = process.env[nombre];
  if (!v) throw new Error(`Falta ${nombre}.`);
  return Buffer.from(v, "base64");
}

// --- contraseñas ---
export function hashClave(clave: string): string {
  const sal = randomBytes(16);
  const h = scryptSync(clave, sal, 32);
  return `scrypt$${sal.toString("base64")}$${h.toString("base64")}`;
}

export function claveCorrecta(clave: string, guardado: string): boolean {
  const [, sal, h] = guardado.split("$");
  if (!sal || !h) return false;
  const esperado = Buffer.from(h, "base64");
  const calculado = scryptSync(clave, Buffer.from(sal, "base64"), esperado.length);
  return timingSafeEqual(esperado, calculado);
}

// --- sesión: cookie "sesion" = <id>.<vence>.<hmac> ---
const COOKIE = "sesion";
const DURACION = 60 * 60 * 24 * 30; // 30 días

function firmar(texto: string): string {
  return createHmac("sha256", secreto("SESION_SECRET")).update(texto).digest("base64url");
}

export function cookieSesion(usuarioId: string): string {
  const vence = Math.floor(Date.now() / 1000) + DURACION;
  const valor = `${usuarioId}.${vence}`;
  return `${COOKIE}=${valor}.${firmar(valor)}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${DURACION}`;
}

export const cookieSalir = () => `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0`;

/** Id del usuario de la sesión, o null si no hay sesión válida. */
export function usuarioDeSesion(req: Request): string | null {
  const cookie = req.headers.get("cookie") ?? "";
  const m = new RegExp(`(?:^|;\\s*)${COOKIE}=([^;]+)`).exec(cookie);
  if (!m) return null;
  const [id, vence, firma] = m[1].split(".");
  if (!id || !vence || !firma) return null;
  const esperada = Buffer.from(firmar(`${id}.${vence}`));
  const recibida = Buffer.from(firma);
  if (esperada.length !== recibida.length || !timingSafeEqual(esperada, recibida)) return null;
  if (Number(vence) < Date.now() / 1000) return null;
  return id;
}

// --- llaves de Solana cifradas en la base ---
export function cifrarLlave(secretKey: Uint8Array): string {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", secreto("CLAVES_SECRET"), iv);
  const datos = Buffer.concat([c.update(secretKey), c.final()]);
  return [iv, c.getAuthTag(), datos].map((b) => b.toString("base64")).join(".");
}

export function descifrarLlave(guardado: string): Uint8Array {
  const [iv, tag, datos] = guardado.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", secreto("CLAVES_SECRET"), iv);
  d.setAuthTag(tag);
  return new Uint8Array(Buffer.concat([d.update(datos), d.final()]));
}

// --- respuestas ---
export const json = (datos: unknown, estado = 200, headers: Record<string, string> = {}) =>
  new Response(JSON.stringify(datos), { status: estado, headers: { "Content-Type": "application/json", ...headers } });

export const fallo = (mensaje: string, estado = 400) => json({ error: mensaje }, estado);

export async function cuerpo<T>(req: Request): Promise<Partial<T>> {
  try {
    return (await req.json()) as Partial<T>;
  } catch {
    return {};
  }
}
