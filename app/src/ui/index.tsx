// Componentes base del diseño "encargo".
// Regla: una pantalla, una acción. Lo secundario va en pestañas u hojas desde abajo.
// La familia ve palabras, nunca "USDC", "wallet" ni "firma".

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { NavLink } from "react-router";
import type { Bolsillo as TipoBolsillo, EstadoBolsillo } from "@sdk";
import { dinero, recortar } from "../lib/formato";

type VarianteBoton = "principal" | "familia" | "pago" | "pollar" | "secundario" | "peligro";

export function Boton({
  variante = "principal",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBoton }) {
  return <button className={`boton boton--${variante} ${className}`} {...props} />;
}

export function Pantalla({ children, ancha, pie }: { children: ReactNode; ancha?: boolean; pie?: ReactNode }) {
  return (
    <div className={`pantalla ${ancha ? "pantalla--ancha" : ""}`}>
      <main className="pantalla__cuerpo">{children}</main>
      {pie}
    </div>
  );
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`tarjeta ${className}`}>{children}</section>;
}

export function Monto({ valor, tam = "m", corto, signo }: { valor: bigint; tam?: "xl" | "l" | "m"; corto?: boolean; signo?: boolean }) {
  return <span className={`monto monto--${tam}`}>{dinero(valor, { corto, signo })}</span>;
}

export function Direccion({ valor }: { valor: string }) {
  return (
    <span className="direccion" title={valor}>
      {recortar(valor)}
    </span>
  );
}

type TipoChip = "exito" | "rechazo" | "dinero" | "pollar" | "neutro";
export function Chip({ tipo = "neutro", children }: { tipo?: TipoChip; children: ReactNode }) {
  return <span className={`chip chip--${tipo}`}>{children}</span>;
}

export function BarraLimite({ estado }: { estado: EstadoBolsillo }) {
  const pct = estado.limite > 0n ? Number((estado.gastado * 100n) / estado.limite) : 0;
  return (
    <div
      className={`barra ${pct > 100 ? "barra--pasada" : ""}`}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.min(pct, 100)}
    >
      <div className="barra__relleno" style={{ width: `${Math.min(pct, 100)}%` }} />
    </div>
  );
}

export const NOMBRE_BOLSILLO: Record<TipoBolsillo | "emergencia", string> = {
  salud: "Salud",
  escuela: "Escuela",
  comida: "Comida",
  libre: "Libre",
  emergencia: "Emergencia 24 h",
};

/** Casilla de color con lo que queda en un bolsillo. */
export function Bolsillo({ tipo, monto }: { tipo: TipoBolsillo | "emergencia"; monto: bigint }) {
  return (
    <div className={`bolsillo bolsillo--${tipo}`}>
      <div className="bolsillo__nombre">{NOMBRE_BOLSILLO[tipo]}</div>
      <div className="bolsillo__monto">{dinero(monto, { corto: true })}</div>
    </div>
  );
}

export interface Pestana {
  a: string;
  texto: string;
  icono: ReactNode;
}
export function TabBar({ pestanas }: { pestanas: Pestana[] }) {
  return (
    <nav className="tabbar" aria-label="Secciones">
      {pestanas.map((p) => (
        <NavLink key={p.a} to={p.a} end>
          {p.icono}
          {p.texto}
        </NavLink>
      ))}
    </nav>
  );
}

export function Hoja({ abierta, alCerrar, children }: { abierta: boolean; alCerrar: () => void; children: ReactNode }) {
  if (!abierta) return null;
  return (
    <div className="hoja__fondo" onClick={alCerrar}>
      <div className="hoja" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
        <div className="hoja__asa" />
        {children}
      </div>
    </div>
  );
}

export function AvisoError({ error }: { error: Error | null }) {
  if (!error) return null;
  return (
    <p className="aviso-error" role="alert">
      {error.message}
    </p>
  );
}

// Íconos de trazo del diseño (24 px, toman el color del texto).
const icono = (d: ReactNode) => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
export const Iconos = {
  inicio: icono(<path d="M4 11l8-6 8 6v8H4z" />),
  pagos: icono(<path d="M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6" />),
  ayuda: icono(
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01" />
    </>,
  ),
  qr: icono(<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M8 12h8" />),
  comercios: icono(<path d="M3 9l2-5h14l2 5M3 9h18v2a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0zM5 13v8h14v-8" />),
  recibos: icono(<path d="M5 2.5h14v19l-3-2-2 2-2-2-2 2-2-2-3 2zM9 8h6M9 12h6" />),
  cobrar: icono(
    <>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <path d="M14 14h3v3M21 14v.01M14 21h3M21 18v3h-1" />
    </>,
  ),
  banco: icono(<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18" />),
};
