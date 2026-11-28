// Mamá · Pago hecho. Pantalla verde para mostrarle al cajero.

import { Navigate, useLocation, useNavigate } from "react-router";
import { dinero } from "../../lib/formato";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { Boton, Iconos, Pantalla, SelloSolana } from "../../ui";
import type { ResultadoPago } from "./Confirmar";
import Voz from "./Voz";
import { montoEnPalabras } from "../../lib/voz";

export default function Pagado() {
  const ir = useNavigate();
  const { nombres } = useSesion();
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
            `Listo, pagó ${montoEnPalabras(BigInt(r.monto))} a ${r.nombre}` +
            (r.emergencia ? " con la reserva de emergencia." : ".") +
            (r.quedan ? ` Le quedan ${montoEnPalabras(BigInt(r.quedan))} ${r.emergencia ? "de emergencia" : "para usar"}.` : "")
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
          {nombres.hijo} ya recibió el recibo.
        </div>
        {!USAR_MOCK && <SelloSolana firma={r.firma} />}
      </div>
      {r.quedan && (
        <div className="fila" style={{ background: "#fff", borderRadius: 18, padding: "16px 18px", fontSize: 19 }}>
          <span>{r.emergencia ? "Le queda de emergencia" : "Le queda para usar"}</span>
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
