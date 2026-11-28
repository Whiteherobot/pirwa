// Componentes base del diseño "encargo".
// Regla: una pantalla, una acción. Lo secundario va en pestañas u hojas desde abajo.
// La familia ve palabras, nunca "USDC", "wallet" ni "firma".

import type { ButtonHTMLAttributes, ReactNode } from "react";
import { NavLink, useNavigate } from "react-router";
import type { Bolsillo as TipoBolsillo, EstadoBolsillo } from "@sdk";
import { dinero, recortar } from "../lib/formato";

type VarianteBoton = "principal" | "familia" | "pago" | "pollar" | "secundario" | "peligro" | "confirmar" | "borde";

export function Boton({
  variante = "principal",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: VarianteBoton }) {
  return <button className={`boton boton--${variante} ${className}`} {...props} />;
}

export function Pantalla({
  children,
  ancha,
  pie,
  tono,
}: {
  children: ReactNode;
  ancha?: boolean;
  pie?: ReactNode;
  tono?: "oscura" | "exito" | "rechazo";
}) {
  return (
    <div className={`pantalla ${ancha ? "pantalla--ancha" : ""} ${tono ? `pantalla--${tono}` : ""}`}>
      <main className="pantalla__cuerpo">{children}</main>
      {pie}
    </div>
  );
}

export function Tarjeta({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`tarjeta ${className}`}>{children}</section>;
}

export function Monto({ valor, tam = "m", corto, signo }: { valor: bigint; tam?: "xxl" | "xl" | "l" | "m"; corto?: boolean; signo?: boolean }) {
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

/** Sello "Verificado en Solana": abre en el explorador de devnet la transacción (o el recibo). */
export function SelloSolana({ firma, cuenta, codigo, rechazo }: { firma?: string; cuenta?: string; codigo?: string; rechazo?: boolean }) {
  if (!firma && !cuenta) return null;
  const href = firma
    ? `https://explorer.solana.com/tx/${firma}?cluster=devnet`
    : `https://explorer.solana.com/address/${cuenta}?cluster=devnet`;
  return (
    <a className={`sello ${rechazo ? "sello--rechazo" : ""}`} href={href} target="_blank" rel="noreferrer">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6z" />
        {rechazo ? <path d="M9.5 9.5l5 5M14.5 9.5l-5 5" /> : <path d="M8.5 12l2.5 2.5 4.5-5" />}
      </svg>
      <span>
        <b>{rechazo ? "Rechazado en Solana" : "Verificado en Solana"}</b> · {firma ? "ver transacción" : "ver recibo"}
      </span>
      {codigo && <span className="sello__codigo">{codigo}</span>}
    </a>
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
  volver: icono(<path d="M15 5l-7 7 7 7" />),
  emergencia: icono(<path d="M12 5v14M5 12h14" />),
  efectivo: icono(
    <>
      <rect x="3" y="6" width="18" height="12" rx="2" />
      <circle cx="12" cy="12" r="2.5" />
    </>,
  ),
  pedir: icono(<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12zM12 8v6M9 11h6" />),
  salir: icono(<path d="M14 5h4a1 1 0 0 1 1 1v12a1 1 0 0 1-1 1h-4M10 16l-4-4 4-4M6 12h10" />),
  cerrar: (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <path d="M7 7l10 10M17 7L7 17" />
    </svg>
  ),
  ok: (
    <svg width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
  banco: icono(<path d="M3 10l9-6 9 6M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 21h18" />),
};

/** Logo: cuadro azul con la flecha del encargo y el nombre. */
export function Logo({ tam = 30, claro }: { tam?: number; claro?: boolean }) {
  return (
    <div className={`logo ${claro ? "logo--claro" : ""}`}>
      <span className="logo__cuadro" style={{ width: tam, height: tam }}>
        <svg width={tam * 0.54} height={tam * 0.54} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 12h12M12 6l6 6-6 6" />
        </svg>
      </span>
      <span className="logo__nombre">encargo</span>
    </div>
  );
}

/** Mismo botón de Google para la mamá y el hijo. */
export function BotonGoogle({ texto = "Entrar con Google", ...props }: { texto?: string; onClick: () => void; disabled?: boolean }) {
  return (
    <Boton variante="pollar" style={{ minHeight: 64, fontSize: 20, borderRadius: 18 }} {...props}>
      <span className="boton-google__g">G</span>
      {texto}
    </Boton>
  );
}

/** Botón "Volver" igual en todas las pantallas (mamá, hijo y comercio). */
export function Volver({ a, texto = "Volver" }: { a: string; texto?: string }) {
  const ir = useNavigate();
  return (
    <button type="button" className="salir" style={{ alignSelf: "flex-start", color: "var(--accion)" }} onClick={() => ir(a)}>
      {Iconos.volver}
      {texto}
    </button>
  );
}
