// Comercio · Cobrar con QR, Pago recibido y Retirar a banco.
// El QR lleva solo dirección + monto (regla del equipo). Cuando llega un recibo nuevo
// a esta dirección por ese monto, pasa solo a "Pago recibido".

import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import type { Recibo } from "@sdk";
import { crearCobro } from "../../lib/qr";
import { MI_COMERCIO } from "../../lib/demo";
import { dinero, leerMonto, recortar } from "../../lib/formato";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { deHoy, registrarRetiroDemo, useCobros } from "../../lib/useCobros";
import { AvisoError, Boton, Chip, Iconos, Monto, Pantalla, Tarjeta } from "../../ui";
import { CodigoQR } from "../hijo/comun";
import { ChipRed, ETIQUETA_RED } from "../comun";

const hora = (s: number) => new Intl.DateTimeFormat("es-EC", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date(s * 1000));

function ListaCobros({ cobros }: { cobros: Recibo[] }) {
  if (!cobros.length) return <p className="texto-2">Todavía no hay cobros hoy.</p>;
  return (
    <div>
      {cobros.map((r) => (
        <div key={r.id} className="dato">
          <span className="texto-2">Pago con encargo · {hora(r.fecha)}</span>
          <b>{dinero(r.monto)}</b>
        </div>
      ))}
    </div>
  );
}

/* ---------- Cobrar ---------- */

export function Cobrar() {
  const { cliente } = useSesion();
  const ir = useNavigate();
  const [texto, setTexto] = useState("12,00");
  const [qr, setQr] = useState<bigint | null>(null);
  const [simulando, setSimulando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const monto = leerMonto(texto);

  const { saldo, error: errorCobros } = useCobros((r) => {
    if (qr !== null && r.monto === qr) ir(`/comercio/recibido?r=${encodeURIComponent(r.id)}`);
  });

  // Solo en mock: hace de Rosa pagando este QR (en devnet se espera el pago real).
  const simular = async () => {
    if (qr === null) return;
    setSimulando(true);
    setError(null);
    try {
      await cliente.pay(MI_COMERCIO.wallet, qr);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setSimulando(false);
    }
  };

  return (
    <>
      <div className="fila">
        <div>
          <div className="texto-2">Comercio</div>
          <b style={{ fontSize: 20 }}>{MI_COMERCIO.nombre}</b>
        </div>
        {saldo !== null && (
          <Link to="/comercio/retirar" style={{ textAlign: "right", textDecoration: "none", color: "inherit" }}>
            <div className="texto-2">En su cuenta</div>
            <b className="monto" style={{ fontSize: 20 }}>
              {dinero(saldo)}
            </b>
          </Link>
        )}
      </div>

      <AvisoError error={errorCobros} />
      <label className="campo">
        Monto a cobrar
        <input
          inputMode="decimal"
          placeholder="0,00"
          value={texto}
          onChange={(e) => {
            setTexto(e.target.value);
            setQr(null);
          }}
        />
      </label>

      {qr === null ? (
        <Boton disabled={!monto} onClick={() => monto && setQr(monto)}>
          {monto ? `Cobrar ${dinero(monto)}` : "Escriba el monto"}
        </Boton>
      ) : (
        <>
          <div className="qr-cobro">
            <CodigoQR texto={crearCobro({ comercio: MI_COMERCIO.wallet, monto: qr })} etiqueta={`Código QR de cobro por ${dinero(qr)}`} />
            <Monto valor={qr} tam="l" />
            <div>Que la clienta escanee este código</div>
            <span className="esperando">Esperando el pago…</span>
          </div>
          <AvisoError error={error} />
          {USAR_MOCK && (
            <Boton variante="borde" disabled={simulando} onClick={simular}>
              {simulando ? "Pagando…" : "Simular pago recibido (demo)"}
            </Boton>
          )}
          <Boton variante="secundario" onClick={() => setQr(null)}>
            Cambiar monto
          </Boton>
        </>
      )}
    </>
  );
}

/* ---------- Pago recibido ---------- */

export function Recibido() {
  const ir = useNavigate();
  const [q] = useSearchParams();
  const id = q.get("r") ?? "";
  const { cobros, error } = useCobros();
  const r = cobros?.find((x) => x.id === id);

  return (
    <Pantalla tono="exito">
      <div style={{ textAlign: "center", display: "grid", gap: 8, paddingTop: 24 }}>
        <span className="circulo-ok" style={{ margin: "0 auto" }}>
          {Iconos.ok}
        </span>
        <div style={{ fontWeight: 700, fontSize: 20 }}>Pago recibido</div>
        {r && (
          <>
            <Monto valor={r.monto} tam="xxl" />
            <div>Pago con encargo · {hora(r.fecha)}</div>
          </>
        )}
      </div>
      <AvisoError error={error} />
      {r && (
        <Tarjeta>
          <div className="dato">
            <span className="texto-2">Ya está en su cuenta</span>
            <b>Al instante</b>
          </div>
          <div className="dato">
            <span className="texto-2">Comisión</span>
            <b>$0,00</b>
          </div>
          <div className="dato">
            <span className="texto-2">Recibo</span>
            {USAR_MOCK ? (
              <span className="direccion">{recortar(r.id)}</span>
            ) : (
              <a className="direccion" href={`https://explorer.solana.com/address/${r.id}?cluster=devnet`} target="_blank" rel="noreferrer">
                {recortar(r.id)}
              </a>
            )}
          </div>
        </Tarjeta>
      )}
      {cobros && (
        <Tarjeta>
          <b>Hoy</b>
          <ListaCobros cobros={deHoy(cobros)} />
        </Tarjeta>
      )}
      <div className="dos-botones">
        <Boton variante="principal" onClick={() => ir("/comercio", { replace: true })}>
          Nuevo cobro
        </Boton>
        <Boton variante="secundario" onClick={() => ir("/comercio/retirar")}>
          Retirar a banco
        </Boton>
      </div>
    </Pantalla>
  );
}

/* ---------- Retirar a banco (simulado) ---------- */

export function RetirarBanco() {
  const { cobros, saldo, error, recargar } = useCobros();
  const [texto, setTexto] = useState<string | null>(null);
  const [hecho, setHecho] = useState<bigint | null>(null);
  const disponible = saldo !== null && saldo > 0n ? saldo : 0n;
  const valor = texto ?? dinero(disponible).replace("$", "");
  const monto = leerMonto(valor);
  const pasa = monto !== null && monto > disponible;

  const retirar = async () => {
    if (!monto || pasa) return;
    registrarRetiroDemo(monto);
    await recargar();
    setTexto("");
    setHecho(monto);
  };

  return (
    <>
      <div className="fila">
        <h1 className="pantalla__titulo">Retirar a banco</h1>
        <ChipRed />
        <Chip>demo</Chip>
      </div>
      <AvisoError error={error} />
      <Tarjeta>
        <div style={{ display: "grid", gap: 14 }}>
          <div className="fila">
            <span className="texto-2">Disponible</span>
            {saldo !== null && <Monto valor={disponible} tam="l" />}
          </div>
          <label className="campo">
            Monto
            <input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => setTexto(e.target.value)} />
          </label>
          <div>
            <div className="texto-2">Cuenta destino</div>
            <b>Banco Pichincha</b>
            <div className="texto-2">Ahorros •••• 4821 · {MI_COMERCIO.nombre}</div>
          </div>
          {monto && !pasa && (
            <div className="fila">
              <span className="texto-2">Recibe</span>
              <b>{dinero(monto)} en dólares</b>
            </div>
          )}
          {pasa && <div className="cuadra cuadra--no">Solo puede retirar hasta {dinero(disponible)}.</div>}
          {hecho !== null && (
            <div className="cuadra cuadra--si" role="status">
              Listo: pedimos el retiro de {dinero(hecho)} a su cuenta.
            </div>
          )}
          <Boton variante="principal" disabled={!monto || pasa || monto === 0n} onClick={retirar}>
            {monto ? `Retirar ${dinero(monto)}` : "Retirar"}
          </Boton>
        </div>
      </Tarjeta>
      <p className="texto-2" style={{ margin: 0 }}>
        Simulado: el paso de USDC a dólares en banco ecuatoriano todavía no está conectado.{" "}
        {USAR_MOCK ? "Los cobros sí son reales en la red." : `Los cobros sí son reales en la red, en ${ETIQUETA_RED}.`}
      </p>
      {cobros && (
        <Tarjeta>
          <b>Cobros de hoy</b>
          <ListaCobros cobros={deHoy(cobros)} />
        </Tarjeta>
      )}
    </>
  );
}
