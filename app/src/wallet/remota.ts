// Billetera de la cuenta: la llave vive cifrada en el servidor. La app arma la transacción
// con el sdk de siempre y /api/firmar la firma (solo instrucciones de nuestro programa).

import { Transaction, VersionedTransaction } from "@solana/web3.js";
import type { Billetera } from "@sdk";

export function crearBilleteraRemota(direccion: string): Billetera {
  return {
    publicKey: direccion,
    async signTransaction<T>(tx: T): Promise<T> {
      const versionada = tx instanceof VersionedTransaction;
      if (!versionada && !(tx instanceof Transaction)) throw new Error("Tipo de transacción desconocido.");
      const bytes = versionada
        ? (tx as VersionedTransaction).serialize()
        : (tx as Transaction).serialize({ requireAllSignatures: false, verifySignatures: false });
      const r = await fetch("/api/firmar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ tx: Buffer.from(bytes).toString("base64") }),
      });
      const datos = (await r.json().catch(() => ({}))) as { tx?: string; error?: string };
      if (!r.ok || !datos.tx) throw new Error(datos.error ?? "No se pudo firmar la transacción.");
      const firmada = Buffer.from(datos.tx, "base64");
      return (versionada ? VersionedTransaction.deserialize(firmada) : Transaction.from(firmada)) as T;
    },
  };
}
