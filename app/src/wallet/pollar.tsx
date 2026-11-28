// Pollar: el hijo entra con Google y recarga la bóveda en un solo paso.
// La bóveda es la cuenta asociada (ATA) de la remesa, así que "pagarle a la remesa"
// con sendPayment deposita directo en ella. Pollar no firma llamadas a nuestro programa
// (ver app/README.md), pero para recargar no hace falta: basta una transferencia.

import { useEffect, useState, type ReactNode } from "react";
import { PollarProvider, usePollar } from "@pollar/react";
import "@pollar/react/styles.css";
import { PublicKey } from "@solana/web3.js";
import { conexion } from "../lib/sesion";

const CLAVE = import.meta.env.VITE_POLLAR_KEY as string | undefined;
export const HAY_POLLAR = Boolean(CLAVE);

export function ProveedorPollar({ children }: { children: ReactNode }) {
  if (!CLAVE) return <>{children}</>;
  return <PollarProvider client={{ apiKey: CLAVE }}>{children}</PollarProvider>;
}

/** Sesión de Pollar con su billetera de Solana y cuánto USDC (del mint de la remesa) tiene. */
export function usePollarSolana(mint: string, refrescar: unknown) {
  const p = usePollar();
  const direccion = p.wallets.find((w) => String(w.chain).toUpperCase() === "SOLANA")?.address ?? null;
  const [saldo, setSaldo] = useState<bigint | null>(null);

  useEffect(() => {
    if (!direccion) return setSaldo(null);
    let vigente = true;
    conexion
      .getParsedTokenAccountsByOwner(new PublicKey(direccion), { mint: new PublicKey(mint) })
      .then((r) => {
        const total = r.value.reduce((t, a) => t + BigInt(a.account.data.parsed.info.tokenAmount.amount), 0n);
        if (vigente) setSaldo(total);
      })
      .catch(() => vigente && setSaldo(null));
    return () => {
      vigente = false;
    };
  }, [direccion, mint, refrescar]);

  /** Transfiere `monto` (unidades de 6 decimales) a la remesa: cae en su bóveda. Devuelve la firma. */
  const recargar = async (remesa: string, monto: bigint): Promise<string> => {
    const r = await p.sendPayment({ chain: "SOLANA", destination: remesa, amount: monto.toString(), mint });
    // "pending" también trae la firma: la transacción ya salió y se confirma en segundos.
    if ((r.status === "success" || r.status === "pending") && r.hash) return r.hash;
    throw new Error("details" in r && r.details ? `Pollar: ${String(r.details)}` : "Pollar no pudo enviar la recarga.");
  };

  return {
    listo: p.configStatus === "ready",
    error: p.configStatus === "error",
    dentro: p.isAuthenticated,
    tieneBilletera: p.hasWallet,
    direccion,
    saldo,
    entrar: () => p.login({ provider: "google" }),
    crearBilletera: () => p.createWallet(),
    salir: p.logout,
    recargar,
  };
}
