// Piezas compartidas por las tres partes de la app.

import { useEffect } from "react";
import { Navigate, Outlet, useNavigate } from "react-router";
import { PROGRAM_ID } from "@sdk";
import { USAR_MOCK, useSesion, type Rol } from "../lib/sesion";
import { useCarga } from "../lib/useCarga";
import { recortar } from "../lib/formato";
import { Chip, Iconos, Pantalla, TabBar, type Pestana } from "../ui";

/** En devnet la plata es USDC de prueba: se dice igual en todas las pantallas de dinero. */
export const ETIQUETA_RED = "USDC de prueba (devnet)";
export function ChipRed() {
  return USAR_MOCK ? null : <Chip tipo="dinero">{ETIQUETA_RED}</Chip>;
}

/** Protege las rutas de un rol. Abrir /mama, /hijo o /comercio directo entra con
 *  la cuenta de demo de ese rol (útil para probar y grabar el video). */
export function GuardiaRol({ rol }: { rol: Rol }) {
  const { rol: actual, billetera, entrar } = useSesion();
  // En devnet la mamá firma pagos: sin billetera la mandamos a entrar.
  const debeEntrar = !USAR_MOCK && rol === "mama" && (actual !== rol || !billetera);
  useEffect(() => {
    if (!debeEntrar && actual !== rol) entrar(rol);
  }, [debeEntrar, actual, rol, entrar]);
  if (debeEntrar) return <Navigate to={`/${rol}/entrar`} replace />;
  if (actual !== rol) return null;
  return <Outlet />;
}

/** Pantallas con barra de pestañas abajo (las de pantalla completa no la llevan). */
export function ConPestanas({ pestanas, ancha }: { pestanas: Pestana[]; ancha?: boolean }) {
  return (
    <Pantalla ancha={ancha} pie={<TabBar pestanas={pestanas} />}>
      <div className="barra-superior">
        <BotonSalir />
      </div>
      <Outlet />
    </Pantalla>
  );
}

/** Sale del rol y vuelve a elegir desde qué lado mirar la app. */
export function BotonSalir() {
  const { salir } = useSesion();
  const ir = useNavigate();
  return (
    <button
      type="button"
      className="salir"
      onClick={() => {
        salir();
        ir("/", { replace: true });
      }}
    >
      {Iconos.salir}
      Salir
    </button>
  );
}

/** Pantalla todavía no construida: dice en qué tarea llega. */
export function Pendiente({ titulo, tarea }: { titulo: string; tarea: string }) {
  return (
    <>
      <h1 className="pantalla__titulo">{titulo}</h1>
      <p className="texto-2">Llega en {tarea}.</p>
    </>
  );
}

/** Pie con el programa en devnet y cuántos recibos reales hay en la red (solo fuera del mock). */
export function PieSolana() {
  const { cliente } = useSesion();
  const { datos: recibos } = useCarga(() => cliente.listRecibos(), [cliente]);
  if (USAR_MOCK) return null;
  const programa = PROGRAM_ID.toBase58();
  return (
    <p className="pie-solana">
      Programa en Solana devnet ·{" "}
      <a href={`https://explorer.solana.com/address/${programa}?cluster=devnet`} target="_blank" rel="noreferrer">
        <span className="direccion">{recortar(programa)}</span>
      </a>
      <br />
      {recibos === null ? "Leyendo recibos de la red…" : `${recibos.length} ${recibos.length === 1 ? "recibo real leído" : "recibos reales leídos"} de la red`}
    </p>
  );
}
