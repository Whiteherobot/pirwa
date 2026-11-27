// Mamá · No se pudo pagar. Igual que "Pagado" pero en rojo: X grande, monto grande,
// a quién, por qué y qué hacer. Si es salud y no alcanza, ofrece la reserva de emergencia.

import { Navigate, useLocation, useNavigate } from "react-router";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { dinero } from "../../lib/formato";
import { AvisoError, Boton, Iconos, Pantalla, SelloSolana } from "../../ui";
import type { ResultadoPago } from "./Confirmar";
import { usePagoEmergencia } from "./Emergencia";
import Voz from "./Voz";

/** Qué puede hacer la mamá según el motivo. */
function queHacer(codigo?: string): string {
  if (codigo === "comercio_no_registrado") return "Pague en efectivo o pídale a la tienda que se registre en encargo.";
  if (codigo === "saldo_insuficiente") return "Pague una parte en efectivo o espere a que Diego recargue.";
  return "Intente de nuevo en un momento.";
}

export default function NoSePudo() {
  const { cliente } = useSesion();
  const ir = useNavigate();
  const r = useLocation().state as ResultadoPago | null;
  const { datos: remesa } = useCarga(() => cliente.getRemesa(), [cliente]);
  const emergencia = usePagoEmergencia();
  if (!r) return <Navigate to="/mama" replace />;

  const monto = BigInt(r.monto);
  const disponible = remesa ? remesa.total - remesa.emergencia : 0n;
  const noRegistrado = r.codigo === "comercio_no_registrado";
  const nombre = noRegistrado && (!r.nombre || r.nombre === "Este comercio") ? "Tienda no registrada" : r.nombre;
  // La reserva de emergencia paga el monto completo, solo en salud (así funciona emergency_pay).
  const puedeEmergencia =
    r.codigo === "saldo_insuficiente" && r.categoria === "salud" && remesa !== null && remesa.emergencia >= monto;

  return (
    <Pantalla tono="rechazo">
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 14, textAlign: "center" }}>
        <span className="circulo-no">{Iconos.cerrar}</span>
        <h1 className="pantalla__titulo" style={{ fontSize: 36, color: "var(--rechazo-texto)" }}>
          No se pudo pagar
        </h1>
        <div className="monto monto-pagado">{dinero(monto)}</div>
        <div style={{ fontSize: 21, fontWeight: 700 }}>{nombre}</div>
        <div className="texto-familia">{noRegistrado ? "Esta tienda no está registrada. No se le cobró nada." : r.mensaje}</div>
        {r.codigo === "saldo_insuficiente" && remesa && <div className="texto-mama">Tiene {dinero(disponible)} para usar.</div>}
        {!USAR_MOCK && <SelloSolana firma={r.firma} codigo={r.codigoPrograma} rechazo />}
        <Voz
          texto={
            `No se pudo pagar en ${nombre}. ` +
            (noRegistrado ? "Esta tienda no está registrada. No se le cobró nada. " : "No se le cobró nada. ") +
            (puedeEmergencia ? "Como es de salud, puede pagarlo con la reserva de emergencia." : queHacer(r.codigo))
          }
        />
        <div className="texto-mama" style={{ background: "#fff", borderRadius: 16, padding: "14px 16px" }}>
          <b>Qué hacer:</b> {puedeEmergencia ? "como es de salud, puede pagarlo con la reserva de emergencia." : queHacer(r.codigo)}
        </div>
      </div>

      <AvisoError error={emergencia.error} />
      {puedeEmergencia && (
        <Boton
          variante="peligro"
          style={{ minHeight: 72, fontSize: 22, borderRadius: 20 }}
          disabled={emergencia.pagando}
          onClick={() => emergencia.pagar(r)}
        >
          {emergencia.pagando ? "Pagando…" : "Pagar con emergencia"}
        </Boton>
      )}
      <Boton variante="pago" disabled={emergencia.pagando} onClick={() => ir("/mama", { replace: true })}>
        Volver al inicio
      </Boton>
    </Pantalla>
  );
}
