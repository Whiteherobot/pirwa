// Hijo · Recibos: la lista completa (pestaña de abajo) y el detalle de cada uno.

import { useParams } from "react-router";
import { PublicKey } from "@solana/web3.js";
import { BOLSILLOS } from "@sdk";
import { conexion, useSesion, USAR_MOCK } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { useRemesaEnVivo } from "../../lib/useRemesaEnVivo";
import { useComercios } from "../../lib/useComercios";
import { dinero, recortar } from "../../lib/formato";
import { AvisoError, Chip, Monto, NOMBRE_BOLSILLO, SelloSolana, Tarjeta, Volver } from "../../ui";
import { ListaRecibos } from "./comun";
import { PieSolana } from "../comun";

const fechaLarga = new Intl.DateTimeFormat("es-EC", { weekday: "long", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false });

export function RecibosHijo() {
  const { cliente } = useSesion();
  const { recibos, nuevos, error } = useRemesaEnVivo(cliente);
  return (
    <>
      <h1 className="pantalla__titulo">Recibos</h1>
      <AvisoError error={error} />
      <Tarjeta>
        <span className="en-vivo">En vivo desde la red Solana</span>
        {recibos ? <ListaRecibos cliente={cliente} recibos={recibos} nuevos={nuevos} /> : <p className="texto-2">Cargando…</p>}
      </Tarjeta>
      <PieSolana />
    </>
  );
}

export function DetalleRecibo() {
  const { cliente, nombres, cuenta } = useSesion();
  const { id = "" } = useParams();
  const { recibos, error } = useRemesaEnVivo(cliente);
  const r = recibos?.find((x) => x.id === id);
  const comercio = useComercios(cliente, r ? [r.comercio] : []);
  const n = recibos && r ? recibos.length - recibos.indexOf(r) : 0;
  // La firma más antigua del recibo es el pago que lo creó.
  const { datos: firmaPago } = useCarga(async () => {
    if (USAR_MOCK || !id) return null;
    const firmas = await conexion.getSignaturesForAddress(new PublicKey(id), { limit: 20 });
    return firmas.at(-1)?.signature ?? null;
  }, [id]);

  return (
    <>
      <Volver a="/hijo/recibos" texto="Recibos" />
      <AvisoError error={error} />
      {recibos && !r && <p className="texto-2">No encontramos ese recibo.</p>}
      {r && (
        <>
          <Tarjeta className="">
            <div style={{ display: "grid", gap: 6, textAlign: "center" }}>
              <Chip tipo={r.emergencia ? "rechazo" : "exito"}>{r.emergencia ? "Pago de emergencia" : "Pago hecho · comercio registrado"}</Chip>
              <Monto valor={r.monto} tam="xl" />
              <b style={{ fontSize: 20 }}>{comercio(r.comercio)?.nombre ?? "Comercio"}</b>
              <span className="texto-2">{fechaLarga.format(new Date(r.fecha * 1000))} · Cuenca</span>
            </div>
          </Tarjeta>
          <Tarjeta>
            <div className="dato">
              <span className="texto-2">Pagó</span>
              <b>{cuenta ? nombres.familia : "Rosa Guamán"}</b>
            </div>
            {r.estado === "por_repartir" ? (
              <div className="dato">
                <span className="color-libre">Por repartir · {nombres.familia} tiene 3 días. Si no, sale de la plata libre.</span>
              </div>
            ) : (
              BOLSILLOS.filter((b) => r.splits?.[b]).map((b) => (
                <div key={b} className="dato">
                  <span className={`color-${b}`}>{NOMBRE_BOLSILLO[b]}</span>
                  <b>{dinero(r.splits![b]!)}</b>
                </div>
              ))
            )}
            {r.facturaHash && (
              <div className="dato">
                <span className="texto-2">Factura</span>
                <span className="direccion" title={r.facturaHash}>
                  foto guardada · {recortar(r.facturaHash, 6)}
                </span>
              </div>
            )}
            <div className="dato">
              <span className="texto-2">Comisión</span>
              <b>$0,00</b>
            </div>
            <div className="dato">
              <span className="texto-2">Recibo n.º</span>
              <span>
                {n} · <span className="direccion">{recortar(r.id)}</span>
              </span>
            </div>
          </Tarjeta>
          {!USAR_MOCK && <SelloSolana firma={r.firma ?? firmaPago ?? undefined} cuenta={r.id} />}
          <p className="texto-2" style={{ margin: 0 }}>
            Este recibo vive en la red y nadie lo puede editar.
          </p>
        </>
      )}
    </>
  );
}
