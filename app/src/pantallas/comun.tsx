// Piezas compartidas por las tres partes de la app.

import { useEffect } from "react";
import { Link, Navigate, Outlet, useNavigate } from "react-router";
import { PROGRAM_ID } from "@sdk";
import { USAR_MOCK, useSesion, type Rol } from "../lib/sesion";
import { useCarga } from "../lib/useCarga";
import { recortar } from "../lib/formato";
import { Chip, Iconos, Logo, Pantalla, TabBar, type Pestana } from "../ui";

/** En devnet la plata es USDC de prueba: se dice igual en todas las pantallas de dinero. */
export const ETIQUETA_RED = "USDC de prueba (devnet)";
export function ChipRed() {
  return USAR_MOCK ? null : <Chip tipo="dinero">{ETIQUETA_RED}</Chip>;
}

/** Protege las rutas de un rol.
 *  - Con cuenta: cada quien a su lado; si su encargo no está activo, a terminar de armarlo.
 *  - Sin cuenta (demo): abrir /mama, /hijo o /comercio directo entra con la cuenta de demo
 *    de ese rol (útil para probar y grabar el video). */
export function GuardiaRol({ rol }: { rol: Rol }) {
  const { rol: actual, billetera, entrar, cuenta } = useSesion();
  if (!USAR_MOCK && cuenta === undefined) return null; // todavía se consulta la sesión
  if (cuenta && rol !== "comercio") {
    const suyo = cuenta.usuario.rol === "envia" ? "hijo" : "mama";
    if (suyo !== rol) return <Navigate to={`/${suyo}`} replace />;
    if (cuenta.encargo?.estado !== "activo") return <Navigate to="/cuenta/encargo" replace />;
    return actual === rol ? <Outlet /> : null;
  }
  return <GuardiaDemo rol={rol} actual={actual} billetera={billetera} entrar={entrar} />;
}

function GuardiaDemo({ rol, actual, billetera, entrar }: { rol: Rol; actual: Rol | null; billetera: unknown; entrar: (r: Rol) => void }) {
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
      <BarraApp />
      <Outlet />
    </Pantalla>
  );
}

/** Barra de arriba: logo, de quién es la pantalla, la red y Salir. */
function BarraApp() {
  const { rol, nombres } = useSesion();
  const quien = rol === "hijo" ? `Panel de ${nombres.hijo}` : rol === "mama" ? nombres.familia : "Caja · Farmacia Don Bosco";
  return (
    <header className="barra-app">
      <Link to="/" aria-label="Ir al inicio">
        <Logo tam={26} />
      </Link>
      <span className="barra-app__rol">{quien}</span>
      <span className="barra-app__der">
        {!USAR_MOCK && <Chip tipo="exito">Solana devnet</Chip>}
        <BotonSalir />
      </span>
    </header>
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
        void salir().then(() => ir("/", { replace: true }));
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
