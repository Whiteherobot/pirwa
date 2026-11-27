// Mamá · Inicio. Por ahora muestra el saldo y los bolsillos leídos del cliente
// para probar el esqueleto; el resto de la pantalla se completa en A3.

import { BOLSILLOS } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { AvisoError, Bolsillo, Monto, Tarjeta } from "../../ui";

export default function InicioMama() {
  const { cliente } = useSesion();
  const { datos: remesa, error, cargando } = useCarga(() => cliente.getRemesa(), [cliente]);

  return (
    <>
      <div style={{ fontSize: "var(--base-familia)" }}>
        Buenas tardes, <b>Rosa</b>
      </div>
      <AvisoError error={error} />
      {cargando && !remesa && <p className="texto-2">Cargando…</p>}
      {remesa && (
        <Tarjeta>
          <div style={{ fontSize: 18, color: "var(--texto-3)" }}>Tiene en total</div>
          <Monto valor={remesa.total} tam="xl" />
          <div className="bolsillos">
            {BOLSILLOS.map((b) => {
              const { limite, gastado } = remesa.bolsillos[b];
              const queda = limite > gastado ? limite - gastado : 0n;
              return <Bolsillo key={b} tipo={b} monto={queda} />;
            })}
            <Bolsillo tipo="emergencia" monto={remesa.emergencia} />
          </div>
        </Tarjeta>
      )}
    </>
  );
}
