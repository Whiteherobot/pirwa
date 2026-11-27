// Phantom Connect: entrar con Google (billetera embebida, sin claves) o con la extensión.
// Firma transacciones de nuestro programa; Pollar no puede (ver app/README.md).

import { useCallback, useEffect, useState, type ReactNode } from "react";
import { AddressType, PhantomProvider, useConnect, usePhantom, useSolana } from "@phantom/react-sdk";
import type { ISolanaChain } from "@phantom/chain-interfaces";
import type { Billetera } from "@sdk";
import type { Rol } from "../lib/sesion";

const APP_ID = import.meta.env.VITE_PHANTOM_APP_ID as string | undefined;
export const HAY_GOOGLE = Boolean(APP_ID);

/** Ruta a la que vuelve Phantom después de entrar con Google. */
export const RUTA_VUELTA = "/volver";
const ROL_PENDIENTE = "remesa:rol-pendiente";

export function ProveedorPhantom({ children }: { children: ReactNode }) {
  return (
    <PhantomProvider
      config={{
        providers: HAY_GOOGLE ? ["google", "injected"] : ["injected"],
        appId: APP_ID,
        addressTypes: [AddressType.solana],
        authOptions: { redirectUrl: `${window.location.origin}${RUTA_VUELTA}` },
      }}
      appName="encargo"
    >
      {children}
    </PhantomProvider>
  );
}

export function crearBilleteraPhantom(solana: ISolanaChain): Billetera {
  const publicKey = solana.publicKey;
  if (!publicKey) throw new Error("La billetera no está conectada.");
  return {
    publicKey,
    async signTransaction<T>(tx: T): Promise<T> {
      // Phantom acepta Transaction o VersionedTransaction de @solana/web3.js 1.x.
      return (await solana.signTransaction(tx as never)) as T;
    },
  };
}

/** Mensaje claro para la familia cuando Phantom no conecta. */
function mensajeConexion(e: Error): string {
  if (/unknown injected|not installed|not found|no provider/i.test(e.message))
    return "No encontramos Phantom en este navegador. Instálelo o entre con Google.";
  if (/reject|cancel|denied|closed/i.test(e.message)) return "Se canceló la entrada. Puede intentar de nuevo.";
  return "No se pudo entrar. Intente de nuevo.";
}

/** Rol que estaba entrando antes de irse a Google (para volver a su pantalla). */
export const rolPendiente = () => sessionStorage.getItem(ROL_PENDIENTE) as Rol | null;

/**
 * Conecta con Phantom y entrega la Billetera cuando está lista.
 * Si la página vuelve de Google ya conectada, también la entrega.
 */
export function useConectarPhantom(rol: Rol, alConectar: (b: Billetera) => void) {
  const { isConnected } = usePhantom();
  const { connect, isConnecting, error } = useConnect();
  const { solana } = useSolana();
  const [errorPropio, setErrorPropio] = useState<Error | null>(null);

  useEffect(() => {
    if (!isConnected || !solana.publicKey) return;
    sessionStorage.removeItem(ROL_PENDIENTE);
    // La extensión firma en la red que tenga elegida: le pedimos devnet. Si no se puede, seguimos.
    solana.switchNetwork("devnet").catch(() => {});
    alConectar(crearBilleteraPhantom(solana));
  }, [isConnected, solana, alConectar]);

  const conectar = useCallback(
    async (provider: "google" | "injected") => {
      setErrorPropio(null);
      sessionStorage.setItem(ROL_PENDIENTE, rol);
      try {
        await connect({ provider });
      } catch (e) {
        sessionStorage.removeItem(ROL_PENDIENTE);
        setErrorPropio(e instanceof Error ? e : new Error(String(e)));
      }
    },
    [connect, rol],
  );

  const e = errorPropio ?? error ?? null;
  return { conectar, conectando: isConnecting, error: e ? new Error(mensajeConexion(e)) : null };
}
