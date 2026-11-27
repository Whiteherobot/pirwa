// Remesa y recibos que se actualizan solos con onRecibo (websocket en devnet).
// Marca como "nuevos" los recibos que llegan mientras la pantalla está abierta.

import { useCallback, useEffect, useState } from "react";
import type { Cliente, Recibo, Remesa } from "@sdk";

export function useRemesaEnVivo(cliente: Cliente) {
  const [remesa, setRemesa] = useState<Remesa | null>(null);
  const [recibos, setRecibos] = useState<Recibo[] | null>(null);
  const [nuevos, setNuevos] = useState<Set<string>>(new Set());
  const [error, setError] = useState<Error | null>(null);

  const recargar = useCallback(async () => {
    try {
      const [r, lista] = await Promise.all([cliente.getRemesa(), cliente.listRecibos()]);
      setRemesa(r);
      setRecibos([...lista].sort((a, b) => b.fecha - a.fecha));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    }
  }, [cliente]);

  useEffect(() => {
    void recargar();
    const dejar = cliente.onRecibo((r) => {
      setRecibos((prev) => {
        const sin = (prev ?? []).filter((x) => x.id !== r.id);
        return [r, ...sin].sort((a, b) => b.fecha - a.fecha);
      });
      setNuevos((prev) => new Set(prev).add(r.id));
      // El saldo y los bolsillos cambian con cada pago o reparto.
      cliente.getRemesa().then(setRemesa, () => {});
    });
    return dejar;
  }, [cliente, recargar]);

  return { remesa, recibos, nuevos, error, recargar };
}
