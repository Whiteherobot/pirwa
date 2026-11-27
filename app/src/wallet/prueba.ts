// Billetera de prueba para devnet: una clave guardada en este navegador.
// Firma con la misma interfaz Billetera que Phantom, así se puede probar el pago real
// sin appId de Phantom y sirve de respaldo en la demo. Nunca usar fuera de devnet.

import { Keypair, Transaction, VersionedTransaction } from "@solana/web3.js";
import type { Billetera } from "@sdk";
import type { Rol } from "../lib/sesion";

const llave = (rol: Rol) => `remesa:billetera-prueba:${rol}`;

function cargar(rol: Rol): Keypair {
  const guardada = localStorage.getItem(llave(rol));
  if (guardada) return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(guardada)));
  const kp = Keypair.generate();
  localStorage.setItem(llave(rol), JSON.stringify(Array.from(kp.secretKey)));
  return kp;
}

/** Dirección de la billetera de prueba de este navegador (la crea si no existe). */
export const direccionDePrueba = (rol: Rol) => cargar(rol).publicKey.toBase58();

export function crearBilleteraPrueba(rol: Rol): Billetera {
  const kp = cargar(rol);
  return {
    publicKey: kp.publicKey.toBase58(),
    async signTransaction<T>(tx: T): Promise<T> {
      if (tx instanceof VersionedTransaction) tx.sign([kp]);
      else if (tx instanceof Transaction) tx.partialSign(kp);
      else throw new Error("Tipo de transacción desconocido.");
      return tx;
    },
  };
}
