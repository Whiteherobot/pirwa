// Hijo · Panel. Esqueleto: saldo, bolsillos con barra y recibos.
// Recibos en vivo, recargar, reglas y retirar llegan en A6.

import { BOLSILLOS } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { cuando, dinero } from "../../lib/formato";
import { AvisoError, BarraLimite, Chip, Monto, NOMBRE_BOLSILLO, Tarjeta } from "../../ui";

export default function PanelHijo() {
  const { cliente } = useSesion();
  const { datos, error } = useCarga(
    async () => ({ remesa: await cliente.getRemesa(), recibos: await cliente.listRecibos() }),
    [cliente],
  );

  return (
    <>
      <h1 className="pantalla__titulo">Encargo para Rosa</h1>
      <AvisoError error={error} />
      {datos && (
        <>
          <Tarjeta>
            <div className="texto-2">Saldo en la bóveda</div>
            <Monto valor={datos.remesa.total} tam="xl" />
          </Tarjeta>
          <Tarjeta>
            {BOLSILLOS.map((b) => {
              const e = datos.remesa.bolsillos[b];
              return (
                <div key={b} style={{ display: "grid", gap: 6, marginBottom: 12 }}>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <b>{NOMBRE_BOLSILLO[b]}</b>
                    <span className="texto-2">
                      {dinero(e.gastado, { corto: true })} de {dinero(e.limite, { corto: true })}
                    </span>
                  </div>
                  <BarraLimite estado={e} />
                </div>
              );
            })}
          </Tarjeta>
          <Tarjeta>
            <b>Últimos recibos</b>
            {datos.recibos.map((r) => (
              <div key={r.id} style={{ display: "flex", justifyContent: "space-between", padding: "10px 0" }}>
                <span>
                  {cuando(r.fecha)}{" "}
                  <Chip tipo={r.estado === "repartido" ? "exito" : "dinero"}>
                    {r.estado === "repartido" ? "repartido" : "por repartir"}
                  </Chip>
                </span>
                <b>{dinero(-r.monto)}</b>
              </div>
            ))}
          </Tarjeta>
        </>
      )}
    </>
  );
}
