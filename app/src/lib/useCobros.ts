// Lado del comercio: sus cobros (recibos que le pagaron) y su saldo, en vivo.
// El sdk no tiene lecturas del comercio, así que se arman aquí sin tocarlo:
// cobros = recibos de la remesa con comercio === mi dirección;
// saldo = cuenta de USDC del comercio en devnet, o la suma de cobros en mock.

import { useCallback, useEffect, useRef, useState } from "react";
import { PublicKey } from "@solana/web3.js";
import type { Recibo } from "@sdk";
import { MI_COMERCIO } from "./demo";
import { conexion, useSesion } from "./sesion";

// Retiros a banco simulados (Pollar no cubre Ecuador todavía): se restan del saldo mostrado.
let retiradoDemo = 0n;
export const registrarRetiroDemo = (monto: bigint) => void (retiradoDemo += monto);

export function useCobros(alLlegar?: (r: Recibo) => void) {
  const { cliente } = useSesion();
  const [cobros, setCobros] = useState<Recibo[] | null>(null);
  const [saldo, setSaldo] = useState<bigint | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const conocidos = useRef<Set<string>>(new Set());
  const avisar = useRef(alLlegar);
  useEffect(() => {
    avisar.current = alLlegar;
  });

  const leerSaldo = useCallback(async (lista: Recibo[]) => {
    if (MI_COMERCIO.token) {
      const s = await conexion.getTokenAccountBalance(new PublicKey(MI_COMERCIO.token));
      setSaldo(BigInt(s.value.amount) - retiradoDemo);
    } else {
      setSaldo(lista.reduce((a, r) => a + r.monto, 0n) - retiradoDemo);
    }
  }, []);

  const recargar = useCallback(async () => {
    try {
      const mios = (await cliente.listRecibos()).filter((r) => r.comercio === MI_COMERCIO.wallet).sort((a, b) => b.fecha - a.fecha);
      mios.forEach((r) => conocidos.current.add(r.id));
      setCobros(mios);
      await leerSaldo(mios);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, [cliente, leerSaldo]);

  useEffect(() => {
    void recargar();
    return cliente.onRecibo((r) => {
      if (r.comercio !== MI_COMERCIO.wallet) return;
      // onRecibo también avisa cuando Rosa reparte un pago viejo: solo los nuevos son cobros.
      const esNuevo = !conocidos.current.has(r.id);
      conocidos.current.add(r.id);
      setCobros((prev) => {
        const lista = [r, ...(prev ?? []).filter((x) => x.id !== r.id)].sort((a, b) => b.fecha - a.fecha);
        void leerSaldo(lista).catch(() => {});
        return lista;
      });
      if (esNuevo) avisar.current?.(r);
    });
  }, [cliente, recargar, leerSaldo]);

  return { cobros, saldo, error, recargar };
}

/** Cobros de hoy (fecha local). */
export const deHoy = (lista: Recibo[]) => {
  const hoy = new Date().toDateString();
  return lista.filter((r) => new Date(r.fecha * 1000).toDateString() === hoy);
};
