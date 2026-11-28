// Sesión de la app: quién entró (rol), con qué billetera, sobre qué encargo y el Cliente del sdk.
// VITE_USE_MOCK=true → datos simulados; false → programa real en devnet.
// Dos maneras de entrar en devnet:
//   - con cuenta (correo y contraseña): la llave vive cifrada en el servidor y el encargo es el
//     de la cuenta (hijo ↔ familia reales, con sus nombres);
//   - modo demo (sin cuenta): las direcciones fijas de sdk/devnet.json, como antes.
// Las pantallas solo usan useSesion() y no saben cuál de los modos es.

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { Connection } from "@solana/web3.js";
import { crearCliente, DEVNET, pdaRemesa, type Billetera, type Cliente } from "@sdk";
import { PublicKey } from "@solana/web3.js";
import { crearBilleteraMock, crearBilleteraSoloLectura } from "../wallet/billetera";
import { crearBilleteraRemota } from "../wallet/remota";
import { leerCuenta, salirCuenta, type VistaCuenta } from "./cuenta";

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

/** El par hijo ↔ beneficiario sobre el que trabaja la sesión. */
interface Par {
  hijo: string;
  beneficiario: string;
}
const PAR_DEMO: Par = { hijo: DEVNET.hijo, beneficiario: DEVNET.beneficiario };

interface Sesion {
  rol: Rol | null;
  billetera: Billetera | null;
  cliente: Cliente;
  /** Cuenta con sesión abierta: undefined mientras se consulta, null si no hay. */
  cuenta: VistaCuenta | null | undefined;
  /** Nombres que muestran las pantallas (los de la cuenta, o Diego y Rosa en la demo). */
  nombres: { hijo: string; familia: string };
  /** Dirección de la remesa: se le paga a ella para recargar (su ATA es la bóveda). */
  direccionRemesa: string;
  /** Entrar en modo demo, con una billetera real (Phantom / prueba) o con la de la demo. */
  entrar(rol: Rol, billetera?: Billetera): void;
  /** Guarda la cuenta (después de registrarse o entrar) y entra con ella. */
  usarCuenta(c: VistaCuenta | null): void;
  /** Vuelve a leer la cuenta del servidor (p. ej. esperando que la familia acepte). */
  refrescarCuenta(): Promise<VistaCuenta | null>;
  salir(): Promise<void>;
}

const ContextoSesion = createContext<Sesion | null>(null);

const rolDeCuenta = (c: VistaCuenta): Rol => (c.usuario.rol === "envia" ? "hijo" : "mama");

export function SesionProvider({ children }: { children: ReactNode }) {
  const [rol, setRol] = useState<Rol | null>(null);
  const [billetera, setBilletera] = useState<Billetera | null>(null);
  const [cuenta, setCuenta] = useState<VistaCuenta | null | undefined>(USAR_MOCK ? null : undefined);

  const usarCuenta = useCallback((c: VistaCuenta | null) => {
    setCuenta(c);
    if (c) {
      setRol(rolDeCuenta(c));
      setBilletera(crearBilleteraRemota(c.usuario.direccion));
    }
  }, []);

  const refrescarCuenta = useCallback(async () => {
    const c = await leerCuenta();
    usarCuenta(c);
    return c;
  }, [usarCuenta]);

  // Al abrir la app, ¿hay una sesión de cuenta?
  useEffect(() => {
    if (USAR_MOCK) return;
    refrescarCuenta().catch(() => setCuenta(null));
  }, [refrescarCuenta]);

  // Con cuenta y encargo vinculado: el par real. Si no, el de la demo.
  const par: Par = useMemo(() => {
    const e = cuenta?.encargo;
    return e?.beneficiario ? { hijo: e.hijo, beneficiario: e.beneficiario } : PAR_DEMO;
  }, [cuenta]);

  const cliente = useMemo(() => {
    if (clienteMock) return clienteMock;
    return crearCliente({
      usarMock: false,
      connection: conexion,
      billetera: billetera ?? crearBilleteraSoloLectura(rol === "hijo" ? par.hijo : rol === "comercio" ? DIRECCION_DEMO.comercio : par.beneficiario),
      hijo: par.hijo,
      beneficiario: par.beneficiario,
      mint: DEVNET.mint,
      // Demo: si el programa rechaza un pago, el rechazo queda como transacción en devnet.
      rechazosEnCadena: true,
      // La caja ve los pagos de cualquier familia, no solo los del encargo de la demo.
      recibosDeComercio: rol === "comercio" ? DIRECCION_DEMO.comercio : undefined,
    });
  }, [billetera, rol, par]);

  const direccionRemesa = useMemo(
    () => (USAR_MOCK ? "" : pdaRemesa(new PublicKey(par.hijo), new PublicKey(par.beneficiario)).toBase58()),
    [par],
  );

  const nombres = useMemo(
    () => ({ hijo: cuenta?.encargo?.nombreHijo ?? "Diego", familia: cuenta?.encargo?.nombreFamilia ?? "Rosa" }),
    [cuenta],
  );

  const entrar = useCallback((r: Rol, b?: Billetera) => {
    setRol(r);
    setBilletera(b ?? (USAR_MOCK ? crearBilleteraMock(DIRECCION_DEMO[r]) : null));
  }, []);

  const salir = useCallback(async () => {
    if (cuenta) await salirCuenta().catch(() => {});
    setCuenta(USAR_MOCK ? null : null);
    setRol(null);
    setBilletera(null);
  }, [cuenta]);

  const valor = useMemo<Sesion>(
    () => ({ rol, billetera, cliente, cuenta, nombres, direccionRemesa, entrar, usarCuenta, refrescarCuenta, salir }),
    [rol, billetera, cliente, cuenta, nombres, direccionRemesa, entrar, usarCuenta, refrescarCuenta, salir],
  );

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>;
}

export function useSesion(): Sesion {
  const s = useContext(ContextoSesion);
  if (!s) throw new Error("useSesion fuera de SesionProvider");
  return s;
}
