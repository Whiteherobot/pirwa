// Hijo · Panel (escritorio y móvil). Saldo, gasto del mes y recibos en vivo.
// Pestañas: Recibos · Bolsillos · Familia.

import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { BOLSILLOS } from "@sdk";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { useRemesaEnVivo } from "../../lib/useRemesaEnVivo";
import { dinero } from "../../lib/formato";
import { AvisoError, BarraLimite, Boton, Direccion, Monto, NOMBRE_BOLSILLO, Tarjeta } from "../../ui";
import { ListaRecibos } from "./comun";

const MES = new Intl.DateTimeFormat("es-EC", { month: "long" }).format(new Date());

type Pestana = "recibos" | "bolsillos" | "familia";

export default function PanelHijo() {
  const { cliente, billetera, nombres, cuenta } = useSesion();
  const ir = useNavigate();
  const { remesa, recibos, nuevos, error } = useRemesaEnVivo(cliente);
  const [pestana, setPestana] = useState<Pestana>("recibos");

  const gastado = remesa ? BOLSILLOS.reduce((a, b) => a + remesa.bolsillos[b].gastado, 0n) : 0n;
  const limites = remesa ? BOLSILLOS.reduce((a, b) => a + remesa.bolsillos[b].limite, 0n) : 0n;
  const porRepartir = recibos?.filter((r) => r.estado === "por_repartir") ?? [];

  return (
    <>
      <div className="cabecera-hijo">
        <div>
          <h1 className="pantalla__titulo">Encargo para {nombres.familia}</h1>
          <span className="texto-2">
            {cuenta ? nombres.hijo : "Cuenca · Diego"} {billetera && <Direccion valor={billetera.publicKey} />}
          </span>
        </div>
        {(USAR_MOCK || billetera) && (
        <div className="acciones">
          <Boton variante="secundario" onClick={() => ir("/hijo/retirar")}>
            Retirar
          </Boton>
          <Boton variante="principal" onClick={() => ir("/hijo/recargar")}>
            Recargar
          </Boton>
        </div>
        )}
      </div>
      {!USAR_MOCK && !billetera && (
        <div className="cuadra cuadra--no">
          Estás mirando sin firmar. Para recargar o retirar, <Link to="/hijo/entrar">entra con tu billetera</Link>.
        </div>
      )}

      <AvisoError error={error} />

      {remesa && (
        <div className="rejilla-panel">
          <Tarjeta>
            <div className="texto-2">Saldo en la bóveda</div>
            <Monto valor={remesa.total} tam="xl" />
            <div className="texto-2">Incluye {dinero(remesa.emergencia)} de emergencia</div>
          </Tarjeta>
          <Tarjeta>
            <div className="texto-2">Gastado en {MES}</div>
            <Monto valor={gastado} tam="l" />
            <div className="texto-2">
              de {dinero(limites)} en bolsillos (+ {dinero(remesa.emergencia, { corto: true })} de emergencia)
            </div>
            {porRepartir.length > 0 && (
              <div className="texto-2" style={{ marginTop: 6 }}>
                {porRepartir.length} {porRepartir.length === 1 ? "pago" : "pagos"} por repartir:{" "}
                {dinero(porRepartir.reduce((a, r) => a + r.monto, 0n))}
              </div>
            )}
          </Tarjeta>
        </div>
      )}

      <div className="pestanas" role="tablist" aria-label="Secciones del panel">
        {(["recibos", "bolsillos", "familia"] as const).map((p) => (
          <button key={p} role="tab" aria-selected={pestana === p} onClick={() => setPestana(p)}>
            {p === "recibos" ? "Recibos" : p === "bolsillos" ? "Bolsillos" : "Familia"}
          </button>
        ))}
      </div>

      {pestana === "recibos" && (
        <Tarjeta>
          <span className="en-vivo">En vivo desde la red Solana</span>
          {recibos ? <ListaRecibos cliente={cliente} recibos={recibos} nuevos={nuevos} /> : <p className="texto-2">Cargando…</p>}
        </Tarjeta>
      )}

      {pestana === "bolsillos" && remesa && (
        <Tarjeta>
          {BOLSILLOS.map((b) => {
            const e = remesa.bolsillos[b];
            const queda = e.limite > e.gastado ? e.limite - e.gastado : 0n;
            return (
              <div key={b} style={{ display: "grid", gap: 6, marginBottom: 14 }}>
                <b className={`color-${b}`}>{NOMBRE_BOLSILLO[b]}</b>
                <BarraLimite estado={e} />
                <div className="texto-2">
                  Usado {dinero(e.gastado, { corto: true })} de {dinero(e.limite, { corto: true })} · <b>quedan {dinero(queda, { corto: true })}</b>
                </div>
              </div>
            );
          })}
          <Link to="/hijo/reglas">Cambiar límites</Link>
        </Tarjeta>
      )}

      {pestana === "familia" && remesa && (
        <Tarjeta>
          <b>{cuenta ? nombres.familia : "Rosa Guamán"}</b>
          <div className="texto-2">
            Billetera <Direccion valor={remesa.beneficiario} />
          </div>
          <p className="texto-2" style={{ marginBottom: 0 }}>
            {nombres.familia} paga sin pedirte permiso. Tú ves cada recibo al instante y ella reparte en casa para qué fue.
          </p>
        </Tarjeta>
      )}
    </>
  );
}
