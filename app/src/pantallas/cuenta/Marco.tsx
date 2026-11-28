// Marco de las pantallas de cuenta. En escritorio: panel de marca (azul) a la izquierda y la
// tarjeta con el formulario a la derecha. En el celular: solo la tarjeta, con el logo arriba.
// El panel puede mostrar el progreso del encargo en vez del texto de marca.

import type { ReactNode } from "react";
import { Link } from "react-router";
import { Logo } from "../../ui";

export function MarcoCuenta({ children, lado }: { children: ReactNode; lado?: ReactNode }) {
  return (
    <div className="marco">
      <aside className="marco__marca">
        <Link to="/" aria-label="Ir al inicio" className="marco__logo">
          <Logo tam={32} claro />
        </Link>
        <div className="marco__lado">{lado ?? <LadoMarca />}</div>
        <p className="marco__pie">En vivo en Solana devnet · USDC de prueba</p>
      </aside>
      <main className="marco__contenido">
        <div className="marco__tarjeta">
          <Link to="/" aria-label="Ir al inicio" className="marco__logo-movil">
            <Logo tam={28} />
          </Link>
          {children}
        </div>
      </main>
    </div>
  );
}

function LadoMarca() {
  return (
    <>
      <h2 className="marco__titulo">Mandas plata a tu familia. Ves en qué se gastó cada centavo.</h2>
      <ComoFunciona />
      <div className="marco__recibo" aria-label="Ejemplo de recibo">
        <span>
          <b>Farmacia Don Bosco</b>
          <small>Salud · pagó con QR · hace 3 s</small>
        </span>
        <b className="marco__recibo-monto">$12,00</b>
        <span className="marco__recibo-sello">✓ Verificado en Solana</span>
      </div>
    </>
  );
}

/** Los tres pasos de encargo. `para`: contado a quien envía o a la familia (que recibe de `de`). */
export function ComoFunciona({ para = "envia", de = "tu familiar" }: { para?: "envia" | "familia"; de?: string }) {
  const pasos =
    para === "envia"
      ? [
          ["Recargas y pones reglas", "Salud, escuela, comida y libre. Una sola vez."],
          ["Tu familia paga con QR", "En un toque, sin pedirte permiso."],
          ["Ves el recibo en vivo", "Cada pago queda verificado en Solana."],
        ]
      : [
          ["Pagas con QR en un toque", "En la farmacia, el súper o la escuela."],
          ["En casa dices para qué fue", "Salud, escuela, comida o libre."],
          [`${de} ve cada recibo`, "Sin que tengas que pedirle permiso."],
        ];
  return (
    <ol className="progreso">
      {pasos.map(([t, d], i) => (
        <li key={t} className="progreso__paso progreso__paso--info">
          <span className="progreso__marca">{i + 1}</span>
          <span>
            <b>{t}</b>
            <small>{d}</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

export type EstadoPaso = "hecho" | "ahora" | "pendiente";

/** Lista de pasos con su estado: lo que ya pasó, lo que está pasando y lo que falta. */
export function Progreso({ titulo, pasos }: { titulo: string; pasos: { texto: string; detalle?: string; estado: EstadoPaso }[] }) {
  return (
    <>
      <h2 className="marco__titulo">{titulo}</h2>
      <ol className="progreso" aria-live="polite">
        {pasos.map((p, i) => (
          <li key={p.texto} className={`progreso__paso progreso__paso--${p.estado}`}>
            <span className="progreso__marca">{p.estado === "hecho" ? "✓" : i + 1}</span>
            <span>
              <b>{p.texto}</b>
              {p.detalle && <small>{p.detalle}</small>}
            </span>
          </li>
        ))}
      </ol>
    </>
  );
}
