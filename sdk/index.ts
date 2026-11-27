// Punto de entrada que usa la app.
// Con USE_MOCK=true devuelve la versión simulada; la real (client.ts) llega en M3.

import { Cliente } from "./types";
import { crearClienteMock } from "./mock";

export * from "./types";
export { COMERCIOS_DEMO } from "./mock";

export function crearCliente(opciones: { usarMock: boolean }): Cliente {
  if (opciones.usarMock) return crearClienteMock();
  throw new Error("El cliente real contra devnet todavía no está listo (tarea M3). Usa USE_MOCK=true.");
}
