// Billeteras de la app. Todo pasa por la interfaz Billetera del sdk
// (publicKey + signTransaction): Phantom en la vida real, estas dos para la demo.

import type { Billetera } from "@sdk";

/** Para el modo mock: no firma nada, el cliente simulado no lo necesita. */
export function crearBilleteraMock(publicKey: string): Billetera {
  return {
    publicKey,
    async signTransaction<T>(tx: T) {
      return tx;
    },
  };
}

/** Para leer devnet antes de entrar: falla si alguien intenta firmar. */
export function crearBilleteraSoloLectura(publicKey: string): Billetera {
  return {
    publicKey,
    async signTransaction<T>(): Promise<T> {
      throw new Error("Primero entre con su cuenta.");
    },
  };
}
