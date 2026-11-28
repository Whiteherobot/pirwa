// Mamá · Inicio: cuánto tiene, por bolsillo, y el botón grande de pagar con QR.

import { Link, useNavigate } from "react-router";
import { BOLSILLOS } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { COMERCIOS } from "../../lib/demo";
import { dinero } from "../../lib/formato";
import { AvisoError, Bolsillo, Boton, Iconos, Monto, Tarjeta } from "../../ui";

// "Coral Hipermercados, Farmacia Don Bosco +1": los dos primeros y cuántos más.
const CERCA = [...COMERCIOS]
  .sort((a, b) => (a.categoria === "comida" ? -1 : b.categoria === "comida" ? 1 : 0))
  .map((c) => c.nombre)
  .reduce((txt, n, i, l) => (i < 2 ? (i ? `${txt}, ${n}` : n) : i === l.length - 1 ? `${txt} +${l.length - 2}` : txt), "");

function saludo() {
  const h = new Date().getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

export default function InicioMama() {
  const { cliente, nombres } = useSesion();
  const ir = useNavigate();
  const { datos, error, cargando } = useCarga(
    async () => {
      const [remesa, recibos] = await Promise.all([cliente.getRemesa(), cliente.listRecibos()]);
      return { remesa, porRepartir: recibos.filter((r) => r.estado === "por_repartir").length };
    },
    [cliente],
  );

  return (
    <>
      <div className="fila">
        <div className="texto-familia">
          {saludo()}, <b>{nombres.familia}</b>
        </div>
        <Boton variante="peligro" style={{ width: "auto", minHeight: 48, fontSize: 18 }} onClick={() => ir("/mama/emergencia")}>
          {Iconos.emergencia}
          Emergencia
        </Boton>
      </div>

      <AvisoError error={error} />
      {cargando && !datos && <p className="texto-2">Cargando…</p>}
      {datos && (
        <>
          <Tarjeta>
            <div style={{ fontSize: 18, color: "var(--texto-3)" }}>Tiene para usar</div>
            <Monto valor={datos.remesa.total - datos.remesa.emergencia} tam="xl" />
            <div className="texto-mama" style={{ color: "var(--texto-3)" }}>
              más {dinero(datos.remesa.emergencia)} de emergencia
            </div>
            <div className="bolsillos">
              {BOLSILLOS.map((b) => {
                const { limite, gastado } = datos.remesa.bolsillos[b];
                return <Bolsillo key={b} tipo={b} monto={limite > gastado ? limite - gastado : 0n} />;
              })}
              <Bolsillo tipo="emergencia" monto={datos.remesa.emergencia} />
            </div>
          </Tarjeta>

          {datos.porRepartir > 0 && (
            <Link
              to="/mama/pagos"
              className="fila"
              style={{
                background: "var(--dinero-suave)",
                borderRadius: 14,
                padding: "12px 14px",
                color: "var(--dinero-texto)",
                fontSize: 18,
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              <span>
                Tiene {datos.porRepartir} {datos.porRepartir === 1 ? "pago" : "pagos"} por repartir
              </span>
              <span>Ver</span>
            </Link>
          )}
        </>
      )}

      <Boton variante="pago" onClick={() => ir("/mama/escanear")}>
        {Iconos.qr}
        Pagar con QR
      </Boton>

      <div className="tarjeta texto-mama" style={{ borderRadius: 18, padding: "12px 16px" }}>
        <b>Aceptan cerca:</b> {CERCA}
      </div>
    </>
  );
}
