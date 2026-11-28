// Mamá · Emergencia 24 h. Paga en una farmacia con la reserva de emergencia
// (emergencyPay: solo comercios de salud, el monto completo sale de la reserva).

import { useState } from "react";
import { useNavigate } from "react-router";
import { ErrorRemesa } from "@sdk";
import { COMERCIOS } from "../../lib/demo";
import { dinero, leerMonto } from "../../lib/formato";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { AvisoError, Boton, Monto, Tarjeta, Volver } from "../../ui";
import { mensajeDeFallo, type ResultadoPago } from "./Confirmar";

/** Paga con la reserva y lleva a "Pagado". Lo usan Confirmar, No se pudo y esta pantalla. */
export function usePagoEmergencia() {
  const { cliente } = useSesion();
  const ir = useNavigate();
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const pagar = async (r: ResultadoPago) => {
    setPagando(true);
    setError(null);
    try {
      const recibo = await cliente.emergencyPay(r.comercio, BigInt(r.monto));
      const despues = await cliente.getRemesa();
      ir("/mama/pagado", {
        replace: true,
        state: {
          ...r,
          emergencia: true,
          firma: recibo.firma,
          reciboId: recibo.id,
          // Sale de la reserva: lo que importa es cuánto queda de emergencia.
          quedan: despues.emergencia.toString(),
          codigo: undefined,
          mensaje: undefined,
        } satisfies ResultadoPago,
      });
    } catch (e) {
      setError(e instanceof ErrorRemesa ? e : new Error(mensajeDeFallo(e)));
      setPagando(false);
    }
  };

  return { pagar, pagando, error };
}

const FARMACIAS = COMERCIOS.filter((c) => c.categoria === "salud");

export default function Emergencia() {
  const { cliente } = useSesion();
  const { datos: remesa, error: errorCarga } = useCarga(() => cliente.getRemesa(), [cliente]);
  const [farmacia, setFarmacia] = useState(FARMACIAS[0]?.wallet ?? "");
  const [texto, setTexto] = useState("");
  const { pagar, pagando, error } = usePagoEmergencia();
  const monto = leerMonto(texto);
  const elegida = FARMACIAS.find((f) => f.wallet === farmacia);
  const pasa = remesa !== null && monto !== null && monto > remesa.emergencia;

  return (
    <>
      <Volver a="/mama" />
      <h1 className="pantalla__titulo" style={{ color: "var(--rechazo-texto)" }}>
        Emergencia 24 h
      </h1>
      <p className="texto-familia" style={{ margin: 0 }}>
        Para medicinas o una consulta urgente. Se paga con la reserva de emergencia y Diego recibe el aviso; no tiene que aprobar.
      </p>
      <AvisoError error={errorCarga} />
      {remesa && (
        <Tarjeta>
          <div className="fila">
            <span className="texto-mama">Reserva de emergencia</span>
            <span style={{ color: "var(--rechazo-texto)" }}>
              <Monto valor={remesa.emergencia} tam="l" />
            </span>
          </div>
        </Tarjeta>
      )}

      <div style={{ display: "grid", gap: 10 }}>
        <span className="texto-mama" style={{ fontWeight: 600 }}>
          ¿Dónde va a pagar?
        </span>
        {FARMACIAS.map((f) => (
          <Boton
            key={f.wallet}
            variante={f.wallet === farmacia ? "principal" : "secundario"}
            style={{ fontSize: 19 }}
            aria-pressed={f.wallet === farmacia}
            onClick={() => setFarmacia(f.wallet)}
          >
            {f.nombre}
          </Boton>
        ))}
      </div>

      <label className="campo texto-mama">
        ¿Cuánto?
        <input inputMode="decimal" placeholder="0,00" value={texto} onChange={(e) => setTexto(e.target.value)} />
      </label>
      {pasa && <div className="cuadra cuadra--no">La reserva solo tiene {dinero(remesa!.emergencia)}.</div>}
      <AvisoError error={error} />

      <Boton
        variante="peligro"
        style={{ minHeight: 72, fontSize: 22, borderRadius: 20 }}
        disabled={!monto || pasa || !elegida || pagando}
        onClick={() =>
          elegida && monto && pagar({ comercio: elegida.wallet, nombre: elegida.nombre, categoria: "salud", monto: monto.toString() })
        }
      >
        {pagando ? "Pagando…" : monto ? `Pagar ${dinero(monto)} con emergencia` : "Escriba el monto"}
      </Boton>
    </>
  );
}
