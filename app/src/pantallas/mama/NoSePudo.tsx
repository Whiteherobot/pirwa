// Mamá · No se pudo pagar. Explica el motivo (mensaje del sdk, ya escrito para ella)
// y ofrece salidas: la reserva de emergencia si es salud, pedirle a Diego o cancelar.

import { useState } from "react";
import { Navigate, useLocation, useNavigate } from "react-router";
import { ErrorRemesa } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { dinero } from "../../lib/formato";
import { AvisoError, Boton, Pantalla } from "../../ui";
import { mensajeDeFallo, type ResultadoPago } from "./Confirmar";

export default function NoSePudo() {
  const { cliente } = useSesion();
  const ir = useNavigate();
  const r = useLocation().state as ResultadoPago | null;
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const { datos: remesa } = useCarga(() => cliente.getRemesa(), [cliente]);
  if (!r) return <Navigate to="/mama" replace />;

  const monto = BigInt(r.monto);
  const disponible = remesa ? remesa.total - remesa.emergencia : 0n;
  // La reserva de emergencia paga el monto completo, solo en salud (así funciona emergency_pay).
  const puedeEmergencia =
    r.codigo === "saldo_insuficiente" && r.categoria === "salud" && remesa !== null && remesa.emergencia >= monto;

  const pagarConEmergencia = async () => {
    setPagando(true);
    setError(null);
    try {
      const recibo = await cliente.emergencyPay(r.comercio, monto);
      const despues = await cliente.getRemesa();
      ir("/mama/pagado", {
        replace: true,
        state: {
          ...r,
          emergencia: true,
          firma: recibo.firma,
          quedan: despues.total.toString(),
          codigo: undefined,
          mensaje: undefined,
        } satisfies ResultadoPago,
      });
    } catch (e) {
      setError(e instanceof ErrorRemesa ? e : new Error(mensajeDeFallo(e)));
      setPagando(false);
    }
  };

  return (
    <Pantalla tono="rechazo">
      <h1 className="pantalla__titulo" style={{ color: "var(--rechazo-texto)" }}>
        No se pudo pagar
      </h1>
      <div className="tarjeta" style={{ display: "grid", gap: 8 }}>
        <div className="fila">
          <b style={{ fontSize: 20 }}>{r.nombre}</b>
          <b className="monto monto--m">{dinero(monto)}</b>
        </div>
        <p className="texto-familia" style={{ margin: 0 }}>
          {r.mensaje}
        </p>
        {r.codigo === "saldo_insuficiente" && remesa && (
          <p style={{ margin: 0, color: "var(--texto-3)", fontSize: 18 }}>
            Su saldo disponible es {dinero(disponible)}.
            {puedeEmergencia && " Puede pagarlo con la reserva de emergencia."}
          </p>
        )}
      </div>

      {puedeEmergencia && (
        <p style={{ margin: 0, fontSize: 17, color: "var(--texto-3)" }}>
          Se usan {dinero(monto)} de la emergencia. Diego recibe el aviso; no tiene que aprobar.
        </p>
      )}
      <AvisoError error={error} />

      <div style={{ marginTop: "auto", display: "grid", gap: 12 }}>
        {puedeEmergencia && (
          <Boton variante="peligro" style={{ minHeight: 72, fontSize: 22, borderRadius: 20 }} disabled={pagando} onClick={pagarConEmergencia}>
            {pagando ? "Pagando…" : "Pagar con emergencia"}
          </Boton>
        )}
        {r.codigo === "saldo_insuficiente" && (
          <Boton variante="secundario" style={{ minHeight: 60, fontSize: 19 }} disabled={pagando} onClick={() => ir("/mama/pedir")}>
            Pedirle más a Diego
          </Boton>
        )}
        <Boton variante="borde" disabled={pagando} onClick={() => ir("/mama", { replace: true })}>
          Cancelar, no pagar
        </Boton>
      </div>
    </Pantalla>
  );
}
