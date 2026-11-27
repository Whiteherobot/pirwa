// Nombres y categorías de los comercios de una lista de recibos (con caché por sesión).

import { useEffect, useState } from "react";
import type { Cliente, Comercio } from "@sdk";

const cache = new Map<string, Comercio | null>();

export function useComercios(cliente: Cliente, direcciones: string[]) {
  const [, setVersion] = useState(0);
  const clave = [...new Set(direcciones)].sort().join(",");

  useEffect(() => {
    const faltan = clave.split(",").filter((d) => d && !cache.has(d));
    if (!faltan.length) return;
    let vivo = true;
    Promise.all(faltan.map(async (d) => cache.set(d, await cliente.getComercio(d).catch(() => null)))).then(() => {
      if (vivo) setVersion((v) => v + 1);
    });
    return () => {
      vivo = false;
    };
  }, [cliente, clave]);

  return (direccion: string) => cache.get(direccion) ?? null;
}
