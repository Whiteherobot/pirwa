// Hijo · Recargar, Reglas y Retirar. Cada una es una acción que firma el hijo.

import { useState } from "react";
import { BOLSILLOS, DEVNET, ErrorRemesa, type Bolsillo } from "@sdk";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { dinero, leerMonto, recortar } from "../../lib/formato";
import { AvisoError, BarraLimite, Boton, Direccion, Monto, NOMBRE_BOLSILLO, Tarjeta, Volver } from "../../ui";
import { mensajeDeFallo } from "../mama/Confirmar";
import { CodigoQR, PideBilletera } from "./comun";
import { ChipRed } from "../comun";

const aError = (e: unknown) => (e instanceof ErrorRemesa ? e : new Error(mensajeDeFallo(e)));

function CampoMonto({ etiqueta, valor, onChange }: { etiqueta: string; valor: string; onChange: (v: string) => void }) {
  return (
    <label className="campo">
      {etiqueta}
      <input inputMode="decimal" placeholder="0,00" value={valor} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Listo({ texto, firma }: { texto: string; firma?: string }) {
  return (
    <div className="cuadra cuadra--si" role="status">
      {texto}
      {firma && !USAR_MOCK && (
        <>
          {" · "}
          <a href={`https://explorer.solana.com/tx/${firma}?cluster=devnet`} target="_blank" rel="noreferrer">
            ver transacción {recortar(firma)}
          </a>
        </>
      )}
    </div>
  );
}

/* ---------- Recargar ---------- */

export function Recargar() {
  const { cliente, billetera } = useSesion();
  const [via, setVia] = useState<"billetera" | "binance">("billetera");
  const [texto, setTexto] = useState("100,00");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<{ monto: bigint; firma: string } | null>(null);
  const { datos: remesa, recargar } = useCarga(() => cliente.getRemesa(), [cliente]);
  const monto = leerMonto(texto);
  // La bóveda es la cuenta de USDC de la remesa.
  const boveda = USAR_MOCK ? (remesa?.direccion ?? "") : DEVNET.boveda;

  const enviar = async () => {
    if (!monto) return;
    setEnviando(true);
    setError(null);
    try {
      const firma = await cliente.fund(monto);
      await recargar();
      setHecho({ monto, firma });
    } catch (e) {
      setError(aError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <Volver a="/hijo" />
      <h1 className="pantalla__titulo">Recargar</h1>
      <ChipRed />
      <div className="pestanas" role="tablist">
        <button role="tab" aria-selected={via === "billetera"} onClick={() => setVia("billetera")}>
          Billetera
        </button>
        <button role="tab" aria-selected={via === "binance"} onClick={() => setVia("binance")}>
          Binance
        </button>
      </div>

      {via === "billetera" ? (
        <Tarjeta>
          <div style={{ display: "grid", gap: 14 }}>
            <CampoMonto etiqueta="Monto en dólares" valor={texto} onChange={setTexto} />
            {remesa && monto && (
              <div className="texto-2">
                La bóveda pasa de {dinero(remesa.total)} a {dinero(remesa.total + monto)}.
              </div>
            )}
            <PideBilletera />
            <AvisoError error={error} />
            {hecho && <Listo texto={`Listo: recargaste ${dinero(hecho.monto)}. Rosa ya lo ve.`} firma={hecho.firma} />}
            <Boton disabled={!monto || enviando || (!USAR_MOCK && !billetera)} onClick={enviar}>
              {enviando ? "Recargando…" : `Recargar ${monto ? dinero(monto) : ""}`}
            </Boton>
            <div className="texto-2" style={{ textAlign: "center" }}>
              Lo firmas en tu billetera.
            </div>
          </div>
        </Tarjeta>
      ) : (
        <Tarjeta>
          <ol className="pasos">
            <li>
              En Binance ve a <b>Retirar → USDC</b>.
            </li>
            <li>
              Elige la red <b>Solana</b>. Con otra red la plata se pierde.
            </li>
            <li>Pega esta dirección de la bóveda de Rosa:</li>
          </ol>
          {boveda && (
            <div className="qr-caja" style={{ marginTop: 14 }}>
              <CodigoQR texto={boveda} etiqueta="Código QR de la dirección de la bóveda" />
              <div style={{ display: "grid", gap: 8 }}>
                <Direccion valor={boveda} />
                <Boton variante="secundario" style={{ width: "auto" }} onClick={() => navigator.clipboard.writeText(boveda)}>
                  Copiar dirección
                </Boton>
              </div>
            </div>
          )}
          <p className="texto-2" style={{ marginBottom: 0 }}>
            Aparece en tu panel en unos segundos. En la red de prueba usa la pestaña Billetera: Binance no opera ahí.
          </p>
        </Tarjeta>
      )}
    </>
  );
}

/* ---------- Reglas (límites por bolsillo) ---------- */

export function Reglas() {
  const { cliente, billetera } = useSesion();
  const { datos: remesa, error: errorCarga, recargar } = useCarga(() => cliente.getRemesa(), [cliente]);
  const [textos, setTextos] = useState<Partial<Record<Bolsillo, string>>>({});
  const [guardando, setGuardando] = useState<Bolsillo | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<{ b: Bolsillo; firma: string } | null>(null);

  const guardar = async (b: Bolsillo, limite: bigint) => {
    setGuardando(b);
    setError(null);
    try {
      const firma = await cliente.setBolsillo(b, limite);
      await recargar();
      setTextos((t) => ({ ...t, [b]: undefined }));
      setHecho({ b, firma });
    } catch (e) {
      setError(aError(e));
    } finally {
      setGuardando(null);
    }
  };

  return (
    <>
      <Volver a="/hijo" />
      <h1 className="pantalla__titulo">Reglas de la plata</h1>
      <p className="texto-2" style={{ margin: 0 }}>
        Las pones una vez. Rosa paga sin pedirte permiso; tú solo ves el recibo. Cada bolsillo sirve en cualquier comercio registrado.
      </p>
      <PideBilletera />
      <AvisoError error={errorCarga ?? error} />
      {hecho && <Listo texto={`Listo: cambiaste el límite de ${NOMBRE_BOLSILLO[hecho.b].toLowerCase()}.`} firma={hecho.firma} />}
      {remesa && (
        <div className="rejilla-panel">
          {BOLSILLOS.map((b) => {
            const e = remesa.bolsillos[b];
            const texto = textos[b] ?? dinero(e.limite).replace("$", "");
            const nuevo = leerMonto(texto);
            const cambio = nuevo !== null && nuevo !== e.limite;
            return (
              <Tarjeta key={b}>
                <div style={{ display: "grid", gap: 8 }}>
                  <b className={`color-${b}`} style={{ fontSize: 18 }}>
                    {NOMBRE_BOLSILLO[b]}
                  </b>
                  <BarraLimite estado={e} />
                  <div className="texto-2">
                    {dinero(e.gastado, { corto: true })} de {dinero(e.limite, { corto: true })} · quedan{" "}
                    {dinero(e.limite > e.gastado ? e.limite - e.gastado : 0n, { corto: true })}
                  </div>
                  <CampoMonto etiqueta="Límite por mes" valor={texto} onChange={(v) => setTextos((t) => ({ ...t, [b]: v }))} />
                  <Boton
                    variante={cambio ? "principal" : "secundario"}
                    disabled={!cambio || guardando !== null || (!USAR_MOCK && !billetera)}
                    onClick={() => nuevo !== null && guardar(b, nuevo)}
                  >
                    {guardando === b ? "Guardando…" : "Guardar límite"}
                  </Boton>
                </div>
              </Tarjeta>
            );
          })}
          <Tarjeta>
            <div style={{ display: "grid", gap: 8 }}>
              <b className="color-emergencia" style={{ fontSize: 18 }}>
                Emergencia
              </b>
              <Monto valor={remesa.emergencia} tam="l" />
              <div className="texto-2">Reserva para salud, las 24 horas. Te avisa cuando Rosa la usa.</div>
            </div>
          </Tarjeta>
        </div>
      )}
    </>
  );
}

/* ---------- Retirar ---------- */

export function Retirar() {
  const { cliente, billetera } = useSesion();
  const { datos: remesa, recargar } = useCarga(() => cliente.getRemesa(), [cliente]);
  const [texto, setTexto] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<{ monto: bigint; firma: string } | null>(null);
  const disponible = remesa ? remesa.total - remesa.emergencia : 0n;
  const monto = leerMonto(texto);
  const pasa = monto !== null && monto > disponible;

  const retirar = async () => {
    if (!monto) return;
    setEnviando(true);
    setError(null);
    try {
      const firma = await cliente.withdraw(monto);
      await recargar();
      setTexto("");
      setHecho({ monto, firma });
    } catch (e) {
      setError(aError(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <>
      <Volver a="/hijo" />
      <h1 className="pantalla__titulo">Retirar saldo</h1>
      <ChipRed />
      <p className="texto-2" style={{ margin: 0 }}>
        Saca la plata que Rosa no ha usado. Vuelve a tu billetera y deja de estar disponible para ella. La reserva de emergencia no se retira.
      </p>
      {remesa && (
        <Tarjeta>
          <div style={{ display: "grid", gap: 14 }}>
            <div className="fila">
              <span className="texto-2">Disponible</span>
              <Monto valor={disponible} tam="l" />
            </div>
            <CampoMonto etiqueta="Cuánto retirar" valor={texto} onChange={setTexto} />
            <div className="chips-monto">
              {[20, 40].map((d) => (
                <Boton key={d} variante="secundario" onClick={() => setTexto(`${d},00`)}>
                  ${d}
                </Boton>
              ))}
              <Boton variante="secundario" onClick={() => setTexto(dinero(disponible).replace("$", ""))}>
                Todo
              </Boton>
            </div>
            {billetera && (
              <div className="fila">
                <span className="texto-2">Llega a</span>
                <Direccion valor={billetera.publicKey} />
              </div>
            )}
            {monto && !pasa && (
              <div className="fila">
                <span className="texto-2">A Rosa le quedan</span>
                <b>{dinero(disponible - monto)}</b>
              </div>
            )}
            {pasa && <div className="cuadra cuadra--no">Solo puedes retirar hasta {dinero(disponible)}.</div>}
            <PideBilletera />
            <AvisoError error={error} />
            {hecho && <Listo texto={`Listo: retiraste ${dinero(hecho.monto)}.`} firma={hecho.firma} />}
            <Boton variante="peligro" disabled={!monto || pasa || enviando || (!USAR_MOCK && !billetera)} onClick={retirar}>
              {enviando ? "Retirando…" : `Retirar ${monto ? dinero(monto) : ""}`}
            </Boton>
          </div>
        </Tarjeta>
      )}
    </>
  );
}
