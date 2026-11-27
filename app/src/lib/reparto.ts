// Reglas del reparto, iguales a las del programa (reclassify):
// la suma tiene que ser igual al pago y lo que no cabe en un bolsillo se pasa a Libre.

import { BOLSILLOS, type Bolsillo, type Remesa, type Splits } from "@sdk";

export interface Desborde {
  bolsillo: Bolsillo;
  queda: bigint; // lo que le quedaba al bolsillo
  exceso: bigint; // lo que se pasa a Libre
}

export function sumar(splits: Splits): bigint {
  return BOLSILLOS.reduce((a, b) => a + (splits[b] ?? 0n), 0n);
}

/** Qué partes no caben y se van a Libre (Libre nunca desborda). */
export function desbordes(remesa: Remesa, splits: Splits): Desborde[] {
  const fuera: Desborde[] = [];
  for (const b of BOLSILLOS) {
    if (b === "libre") continue;
    const parte = splits[b] ?? 0n;
    const { limite, gastado } = remesa.bolsillos[b];
    const queda = limite > gastado ? limite - gastado : 0n;
    if (parte > queda) fuera.push({ bolsillo: b, queda, exceso: parte - queda });
  }
  return fuera;
}

/** sha256 en hex de un archivo (la foto de la factura). */
export async function hashArchivo(archivo: Blob): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", await archivo.arrayBuffer());
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Días que quedan para repartir (plazo de 3 días, solo informativo: el programa no lo exige). */
export function diasParaRepartir(fecha: number, ahora = Date.now() / 1000): number {
  return Math.max(0, Math.ceil((fecha + 3 * 86400 - ahora) / 86400));
}
