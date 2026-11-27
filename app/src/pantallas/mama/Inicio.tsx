// Mamá · Inicio: cuánto tiene, por bolsillo, y el botón grande de pagar con QR.

import { Link, useNavigate } from "react-router";
import { BOLSILLOS } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { FARMACIA_CERCA } from "../../lib/demo";
import { AvisoError, Bolsillo, Boton, Iconos, Monto, Tarjeta } from "../../ui";

function saludo() {
  const h = new Date().getHours();
  return h < 12 ? "Buenos días" : h < 19 ? "Buenas tardes" : "Buenas noches";
}

export default function InicioMama() {
  const { cliente } = useSesion();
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
          {saludo()}, <b>Rosa</b>
        </div>
        <Boton variante="peligro" style={{ width: "auto", minHeight: 44 }} onClick={() => ir("/mama/emergencia")}>
          {Iconos.emergencia}
          Emergencia
        </Boton>
      </div>

      <AvisoError error={error} />
      {cargando && !datos && <p className="texto-2">Cargando…</p>}
      {datos && (
        <>
          <Tarjeta>
            <div style={{ fontSize: 18, color: "var(--texto-3)" }}>Tiene en total</div>
            <Monto valor={datos.remesa.total} tam="xl" />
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
                fontSize: 17,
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

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10 }}>
        <Boton variante="secundario" className="boton--grande" onClick={() => ir("/mama/efectivo")}>
          <span style={{ color: "var(--dinero)" }}>{Iconos.efectivo}</span>
          Efectivo
        </Boton>
        <Boton variante="secundario" className="boton--grande" onClick={() => ir("/mama/pedir")}>
          <span style={{ color: "var(--accion)" }}>{Iconos.pedir}</span>
          Pedir a Diego
        </Boton>
      </div>

      <div className="tarjeta fila" style={{ borderRadius: 18, padding: "12px 16px" }}>
        <span>
          <b>Aceptan cerca:</b> {FARMACIA_CERCA.nombre}
        </span>
        <span className="texto-2">24 h</span>
      </div>
    </>
  );
}
