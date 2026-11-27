// Mamá · Confirmar pago (un toque). Muestra comercio, monto y lo que le queda;
// al tocar "Pagar" llama a pay(). No pide elegir bolsillo: se reparte en casa.

import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { ErrorRemesa } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { dinero } from "../../lib/formato";
import { AvisoError, Boton, Monto, Pantalla } from "../../ui";
import { usePagoEmergencia } from "./Emergencia";
import Voz from "./Voz";
import { montoEnPalabras } from "../../lib/voz";

/** Lo que viaja a las pantallas de resultado (montos en texto: el historial no guarda bigint en todos lados). */
export interface ResultadoPago {
  comercio: string;
  nombre: string;
  categoria?: string;
  monto: string;
  quedan?: string;
  emergencia?: boolean;
  firma?: string;
  reciboId?: string;
  codigo?: string;
  mensaje?: string;
}

/** Errores que no vienen del programa (billetera, red, SOL para la comisión). */
export function mensajeDeFallo(e: unknown): string {
  const m = e instanceof Error ? e.message : String(e);
  if (/reject|cancel|denied/i.test(m)) return "Canceló el pago. No se le cobró nada.";
  if (/insufficient (funds|lamports)|no record of a prior credit/i.test(m))
    return "Falta saldo para la comisión de la red. Avísele a Diego. No se le cobró nada.";
  if (/Primero entre/i.test(m)) return m;
  return "No se pudo enviar el pago. Revise su conexión e intente de nuevo.";
}

export default function Confirmar() {
  const { cliente } = useSesion();
  const ir = useNavigate();
  const [params] = useSearchParams();
  const comercio = params.get("a") ?? "";
  const monto = /^\d+$/.test(params.get("m") ?? "") ? BigInt(params.get("m")!) : 0n;
  const [pagando, setPagando] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const { datos, error: errorCarga } = useCarga(
    async () => {
      const [c, remesa] = await Promise.all([cliente.getComercio(comercio), cliente.getRemesa()]);
      return { c, remesa };
    },
    [cliente, comercio],
  );

  const emergencia = usePagoEmergencia();

  if (!comercio || monto <= 0n) return <Navigate to="/mama" replace />;

  const base: ResultadoPago = { comercio, nombre: datos?.c?.nombre ?? "Este comercio", categoria: datos?.c?.categoria, monto: monto.toString() };

  // Si el comercio no existe o no está registrado, ni intentamos pagar.
  if (datos && !datos.c?.registrado) {
    return (
      <Navigate
        to="/mama/no-se-pudo"
        replace
        state={{ ...base, codigo: "comercio_no_registrado", mensaje: "Este comercio no está registrado. No se le cobró nada." }}
      />
    );
  }

  const pagar = async () => {
    setPagando(true);
    setError(null);
    try {
      const recibo = await cliente.pay(comercio, monto);
      const remesa = await cliente.getRemesa();
      ir("/mama/pagado", {
        replace: true,
        state: { ...base, quedan: (remesa.total - remesa.emergencia).toString(), firma: recibo.firma, reciboId: recibo.id } satisfies ResultadoPago,
      });
    } catch (e) {
      if (e instanceof ErrorRemesa) {
        ir("/mama/no-se-pudo", { replace: true, state: { ...base, codigo: e.codigo, mensaje: e.message } satisfies ResultadoPago });
      } else {
        console.error("pay falló", e);
        setError(new Error(mensajeDeFallo(e)));
        setPagando(false);
      }
    }
  };

  // Lo que puede gastar: el total menos la reserva de emergencia (así lo revisa el programa).
  const disponible = datos ? datos.remesa.total - datos.remesa.emergencia : null;
  const noAlcanza = disponible !== null && monto > disponible;
  const conEmergencia = noAlcanza && datos?.c?.categoria === "salud" && datos.remesa.emergencia >= monto;

  return (
    <Pantalla>
      <div style={{ fontSize: 22, fontWeight: 600 }}>¿Pagar esto?</div>
      <AvisoError error={errorCarga} />
      <div className="tarjeta" style={{ borderRadius: 24, padding: "30px 20px", textAlign: "center", display: "grid", gap: 8 }}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{datos?.c?.nombre ?? "…"}</div>
        <Monto valor={monto} tam="xxl" />
        {disponible !== null && !noAlcanza && (
          <div style={{ fontSize: 19, color: "var(--texto-3)" }}>Le quedan {dinero(disponible - monto)} para usar</div>
        )}
      </div>
      {datos?.c && disponible !== null && (
        <Voz
          texto={
            noAlcanza
              ? `No le alcanza. Tiene ${montoEnPalabras(disponible)} para usar.` +
                (conEmergencia ? " Como es de salud, puede pagarlo con la reserva de emergencia." : " No se le cobró nada.")
              : `Va a pagar ${montoEnPalabras(monto)} en ${datos.c.nombre}. Si está bien, toque el botón verde.`
          }
        />
      )}
      {noAlcanza ? (
        <div className="tarjeta" style={{ borderRadius: 18, padding: "16px 18px", fontSize: 19, lineHeight: 1.45, background: "var(--rechazo-suave)", color: "var(--rechazo-texto)" }}>
          <b>No le alcanza.</b> Tiene {dinero(disponible!)} para usar.
          {conEmergencia ? " Como es de salud, puede pagarlo con la reserva de emergencia." : " No se le cobró nada."}
        </div>
      ) : (
        <>
          <div className="tarjeta" style={{ borderRadius: 18, padding: "16px 18px", fontSize: 19, lineHeight: 1.45, color: "var(--texto-3)" }}>
            No tiene que elegir nada ahora. <b style={{ color: "var(--tinta)" }}>En casa puede decir para qué fue</b> desde "Mis pagos".
          </div>
          <div style={{ fontSize: 18, color: "var(--texto-3)" }}>Comisión de la red: menos de un centavo</div>
        </>
      )}
      <AvisoError error={error ?? emergencia.error} />
      <div style={{ marginTop: "auto", display: "grid", gap: 12 }}>
        {!noAlcanza && (
          <Boton variante="confirmar" disabled={!datos || pagando} onClick={pagar}>
            {pagando ? "Pagando…" : `Pagar ${dinero(monto)}`}
          </Boton>
        )}
        {conEmergencia && (
          <Boton
            variante="peligro"
            style={{ minHeight: 72, fontSize: 22, borderRadius: 20 }}
            disabled={emergencia.pagando}
            onClick={() => emergencia.pagar({ ...base, nombre: datos!.c!.nombre })}
          >
            {emergencia.pagando ? "Pagando…" : `Pagar ${dinero(monto)} con emergencia`}
          </Boton>
        )}
        <Boton variante="borde" disabled={pagando || emergencia.pagando} onClick={() => ir("/mama", { replace: true })}>
          {noAlcanza ? "Volver al inicio" : "No, cancelar"}
        </Boton>
      </div>
    </Pantalla>
  );
}
