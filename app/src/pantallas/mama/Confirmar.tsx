// Mamá · Confirmar pago (un toque). Muestra comercio, monto y lo que le queda;
// al tocar "Pagar" llama a pay(). No pide elegir bolsillo: se reparte en casa.

import { useState } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router";
import { ErrorRemesa } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { dinero } from "../../lib/formato";
import { AvisoError, Boton, Monto, Pantalla } from "../../ui";

/** Lo que viaja a las pantallas de resultado (montos en texto: el historial no guarda bigint en todos lados). */
export interface ResultadoPago {
  comercio: string;
  nombre: string;
  categoria?: string;
  monto: string;
  quedan?: string;
  emergencia?: boolean;
  codigo?: string;
  mensaje?: string;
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
      await cliente.pay(comercio, monto);
      const remesa = await cliente.getRemesa();
      ir("/mama/pagado", { replace: true, state: { ...base, quedan: remesa.total.toString() } satisfies ResultadoPago });
    } catch (e) {
      if (e instanceof ErrorRemesa) {
        ir("/mama/no-se-pudo", { replace: true, state: { ...base, codigo: e.codigo, mensaje: e.message } satisfies ResultadoPago });
      } else {
        setError(e instanceof Error ? e : new Error(String(e)));
        setPagando(false);
      }
    }
  };

  return (
    <Pantalla>
      <div style={{ fontSize: 22, fontWeight: 600 }}>¿Pagar esto?</div>
      <AvisoError error={errorCarga} />
      <div className="tarjeta" style={{ borderRadius: 24, padding: "30px 20px", textAlign: "center", display: "grid", gap: 8 }}>
        <div style={{ fontSize: 22, fontWeight: 700 }}>{datos?.c?.nombre ?? "…"}</div>
        <Monto valor={monto} tam="xxl" />
        {datos && (
          <div style={{ fontSize: 18, color: "var(--texto-3)" }}>
            Le quedan {dinero(datos.remesa.total > monto ? datos.remesa.total - monto : 0n)} después
          </div>
        )}
      </div>
      <div className="tarjeta" style={{ borderRadius: 18, padding: "16px 18px", fontSize: 18, lineHeight: 1.45, color: "var(--texto-3)" }}>
        No tiene que elegir nada ahora. <b style={{ color: "var(--tinta)" }}>En casa puede decir para qué fue</b> desde "Mis pagos".
      </div>
      <div style={{ fontSize: 16, color: "var(--pollar)" }}>Sin comisión</div>
      <AvisoError error={error} />
      <div style={{ marginTop: "auto", display: "grid", gap: 12 }}>
        <Boton variante="confirmar" disabled={!datos || pagando} onClick={pagar}>
          {pagando ? "Pagando…" : `Pagar ${dinero(monto)}`}
        </Boton>
        <Boton variante="borde" disabled={pagando} onClick={() => ir("/mama", { replace: true })}>
          No, cancelar
        </Boton>
      </div>
    </Pantalla>
  );
}
