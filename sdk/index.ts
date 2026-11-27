// Punto de entrada que usa la app.
//   crearCliente({ usarMock: true })                       → datos simulados en memoria
//   crearCliente({ usarMock: false, connection, billetera,  → programa real en devnet
//                  hijo, beneficiario, mint })               (direcciones en DEVNET)

import { Cliente } from "./types";
import { crearClienteMock } from "./mock";
import { crearClienteReal, type OpcionesClienteReal } from "./client";

export * from "./types";
export { COMERCIOS_DEMO, reiniciarMock } from "./mock";
export { crearClienteReal, pdaRemesa, pdaComercio, PROGRAM_ID } from "./client";
export { default as DEVNET } from "./devnet.json" with { type: "json" };

export type OpcionesCliente = { usarMock: true } | ({ usarMock: false } & OpcionesClienteReal);

export function crearCliente(op: OpcionesCliente): Cliente {
  return op.usarMock ? crearClienteMock() : crearClienteReal(op);
}
