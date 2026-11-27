// Mamá · Pago hecho. Pantalla verde para mostrarle al cajero.

import { Navigate, useLocation, useNavigate } from "react-router";
import { dinero, recortar } from "../../lib/formato";
import { USAR_MOCK } from "../../lib/sesion";
import { Boton, Iconos, Pantalla } from "../../ui";
import type { ResultadoPago } from "./Confirmar";
import Voz from "./Voz";
import { montoEnPalabras } from "../../lib/voz";

export default function Pagado() {
  const ir = useNavigate();
  const r = useLocation().state as ResultadoPago | null;
  if (!r) return <Navigate to="/mama" replace />;

  return (
    <Pantalla tono="exito">
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 16, textAlign: "center" }}>
        <span className="circulo-ok">{Iconos.ok}</span>
        <h1 className="pantalla__titulo" style={{ fontSize: 40, color: "var(--exito-texto)" }}>
          Listo, pagado
        </h1>
        <div className="monto monto-pagado">
          {dinero(BigInt(r.monto))}
        </div>
        <div style={{ fontSize: 21 }}>a {r.nombre}</div>
        <Voz
          texto={
            `Listo, pagó ${montoEnPalabras(BigInt(r.monto))} a ${r.nombre}.` +
            (r.quedan ? ` Le quedan ${montoEnPalabras(BigInt(r.quedan))} para usar.` : "")
          }
        />
        {r.emergencia ? (
          <div style={{ fontSize: 18, color: "#3f4f45" }}>Se pagó con la reserva de emergencia.</div>
        ) : (
          <div style={{ fontSize: 18, color: "#3f4f45" }}>En casa puede decir para qué fue.</div>
        )}
        <div style={{ fontSize: 18, color: "#3f4f45" }}>
          Muéstrele esta pantalla al cajero.
          <br />
          Diego ya recibió el recibo.
        </div>
        {r.firma && !USAR_MOCK && (
          <a
            href={`https://explorer.solana.com/tx/${r.firma}?cluster=devnet`}
            target="_blank"
            rel="noreferrer"
            style={{ fontSize: 18, color: "var(--exito-texto)" }}
          >
            Ver comprobante · <span className="direccion">{recortar(r.firma)}</span>
          </a>
        )}
      </div>
      {r.quedan && (
        <div className="fila" style={{ background: "#fff", borderRadius: 18, padding: "16px 18px", fontSize: 19 }}>
          <span>Le queda para usar</span>
          <b className="monto" style={{ fontSize: 26, color: "var(--dinero)" }}>
            {dinero(BigInt(r.quedan))}
          </b>
        </div>
      )}
      {!r.emergencia && (
        <Boton variante="borde" onClick={() => ir(r.reciboId ? `/mama/pagos?r=${r.reciboId}` : "/mama/pagos", { replace: true })}>
          Repartir ahora
        </Boton>
      )}
      <Boton variante="pago" onClick={() => ir("/mama", { replace: true })}>
        Volver al inicio
      </Boton>
    </Pantalla>
  );
}
