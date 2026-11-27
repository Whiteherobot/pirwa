// Sesión de la app: quién entró (rol), con qué billetera y el Cliente del sdk.
// VITE_USE_MOCK=true → datos simulados; false → programa real en devnet.
// Las pantallas solo usan useSesion() y no saben cuál de los dos es.

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Connection } from "@solana/web3.js";
import { crearCliente, DEVNET, type Billetera, type Cliente } from "@sdk";
import { crearBilleteraMock, crearBilleteraSoloLectura } from "../wallet/billetera";

export type Rol = "mama" | "hijo" | "comercio";

export const USAR_MOCK = import.meta.env.VITE_USE_MOCK !== "false";

/** Dirección con la que entra cada rol en la demo. */
export const DIRECCION_DEMO: Record<Rol, string> = {
  mama: DEVNET.beneficiario,
  hijo: DEVNET.hijo,
  comercio: DEVNET.comercios[0].wallet,
};

// Un solo mock para toda la app: así lo que paga la mamá lo ve el hijo y el comercio.
const clienteMock = USAR_MOCK ? crearCliente({ usarMock: true }) : null;
// Solo en desarrollo: window.__clienteMock.pay(...) simula a Rosa pagando mientras se muestra el panel del hijo.
if (import.meta.env.DEV && clienteMock) (window as unknown as { __clienteMock: Cliente }).__clienteMock = clienteMock;
export const conexion = new Connection(import.meta.env.VITE_RPC_URL ?? DEVNET.rpc, "confirmed");

interface Sesion {
  rol: Rol | null;
  billetera: Billetera | null;
  cliente: Cliente;
  /** Entrar con una billetera real (Phantom) o, sin ella, con la de la demo. */
  entrar(rol: Rol, billetera?: Billetera): void;
  salir(): void;
}

const ContextoSesion = createContext<Sesion | null>(null);

export function SesionProvider({ children }: { children: ReactNode }) {
  const [rol, setRol] = useState<Rol | null>(null);
  const [billetera, setBilletera] = useState<Billetera | null>(null);

  const cliente = useMemo(() => {
    if (clienteMock) return clienteMock;
    return crearCliente({
      usarMock: false,
      connection: conexion,
      billetera: billetera ?? crearBilleteraSoloLectura(DIRECCION_DEMO[rol ?? "mama"]),
      hijo: DEVNET.hijo,
      beneficiario: DEVNET.beneficiario,
      mint: DEVNET.mint,
      // Demo: si el programa rechaza un pago, el rechazo queda como transacción en devnet.
      rechazosEnCadena: true,
    });
  }, [billetera, rol]);

  const entrar = useCallback((r: Rol, b?: Billetera) => {
    setRol(r);
    setBilletera(b ?? (USAR_MOCK ? crearBilleteraMock(DIRECCION_DEMO[r]) : null));
  }, []);
  const salir = useCallback(() => {
    setRol(null);
    setBilletera(null);
  }, []);

  const valor = useMemo<Sesion>(
    () => ({ rol, billetera, cliente, entrar, salir }),
    [rol, billetera, cliente, entrar, salir],
  );

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>;
}

export function useSesion(): Sesion {
  const s = useContext(ContextoSesion);
  if (!s) throw new Error("useSesion fuera de SesionProvider");
  return s;
}
