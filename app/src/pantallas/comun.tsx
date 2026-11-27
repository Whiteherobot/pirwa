// Piezas compartidas por las tres partes de la app.

import { useEffect } from "react";
import { Outlet } from "react-router";
import { useSesion, type Rol } from "../lib/sesion";
import { Pantalla, TabBar, type Pestana } from "../ui";

/** Protege las rutas de un rol. Abrir /mama, /hijo o /comercio directo entra con
 *  la cuenta de demo de ese rol (útil para probar y grabar el video). */
export function GuardiaRol({ rol }: { rol: Rol }) {
  const { rol: actual, entrar } = useSesion();
  useEffect(() => {
    if (actual !== rol) entrar(rol);
  }, [actual, rol, entrar]);
  if (actual !== rol) return null;
  return <Outlet />;
}

/** Pantallas con barra de pestañas abajo (las de pantalla completa no la llevan). */
export function ConPestanas({ pestanas, ancha }: { pestanas: Pestana[]; ancha?: boolean }) {
  return (
    <Pantalla ancha={ancha} pie={<TabBar pestanas={pestanas} />}>
      <Outlet />
    </Pantalla>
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
