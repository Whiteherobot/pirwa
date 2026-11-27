// Adaptador de Phantom Connect a la interfaz Billetera del sdk.
// Sirve igual para la billetera embebida (Google/Apple) y para la extensión.

import type { ISolanaChain } from "@phantom/chain-interfaces";
import type { Billetera } from "../../../sdk/types";

export function crearBilleteraPhantom(solana: ISolanaChain): Billetera {
  const publicKey = solana.publicKey;
  if (!publicKey) throw new Error("La billetera no está conectada.");

  return {
    publicKey,
    async signTransaction<T>(tx: T): Promise<T> {
      // Phantom acepta Transaction o VersionedTransaction de @solana/web3.js.
      return (await solana.signTransaction(tx as never)) as T;
    },
  };
}
