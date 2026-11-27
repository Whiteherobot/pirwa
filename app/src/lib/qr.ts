// Formato del QR de cobro. Regla del equipo: el QR solo lleva dirección + monto.
// Usamos el formato de Solana Pay (solana:<dirección>?amount=<dólares>), así cualquier
// lector lo entiende; la app nunca transfiere directo, llama a pay().

import { leerMonto } from "./formato";

export interface Cobro {
  comercio: string; // wallet del comercio
  monto: bigint; // micro-USDC
}

export function crearCobro({ comercio, monto }: Cobro): string {
  const dolares = (Number(monto) / 1_000_000).toFixed(2);
  return `solana:${comercio}?amount=${dolares}`;
}

/** Devuelve null si el texto no es un cobro válido. */
export function leerCobro(texto: string): Cobro | null {
  // Solo revisa la forma. Si la dirección no es de un comercio registrado, Confirmar lo
  // detecta con getComercio() y el programa lo rechaza en pay(). (Las direcciones del
  // mock no son base58 válido, por eso no se valida con PublicKey.)
  const m = /^solana:([A-Za-z0-9]{32,44})\?(.*)$/.exec(texto.trim());
  if (!m) return null;
  const amount = new URLSearchParams(m[2]).get("amount");
  const monto = amount ? leerMonto(amount) : null;
  if (!monto || monto <= 0n) return null;
  return { comercio: m[1], monto };
}

/** Ruta de la pantalla Confirmar para un cobro. */
export const rutaConfirmar = (c: Cobro) => `/mama/pagar?a=${c.comercio}&m=${c.monto}`;
