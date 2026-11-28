// Hijo · Recargar, Reglas y Retirar. Cada una es una acción que firma el hijo.

import { useState } from "react";
import { useSearchParams } from "react-router";
import { BOLSILLOS, DEVNET, ErrorRemesa, type Bolsillo } from "@sdk";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { dinero, leerMonto, recortar } from "../../lib/formato";
import { AvisoError, BarraLimite, Boton, BotonGoogle, Direccion, Monto, NOMBRE_BOLSILLO, Tarjeta, Volver } from "../../ui";
import { HAY_POLLAR, ProveedorPollar, usePollarSolana } from "../../wallet/pollar";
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
  const { cliente, billetera, nombres } = useSesion();
  const [params, setParams] = useSearchParams();
  const via = (params.get("via") as "billetera" | "pollar" | "binance" | null) ?? "billetera";
  const setVia = (v: "billetera" | "pollar" | "binance") => setParams({ via: v }, { replace: true });
  const [texto, setTexto] = useState("100,00");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<{ monto: bigint; firma: string } | null>(null);
  const { datos: remesa, recargar } = useCarga(() => cliente.getRemesa(), [cliente]);
  const monto = leerMonto(texto);
  // La bóveda es la cuenta asociada de la remesa: se le paga a la dirección de la remesa
  // (Binance, Pollar o cualquier billetera crean o usan esa cuenta solas).
  const { direccionRemesa: remesaSesion } = useSesion();
  const direccionRemesa = USAR_MOCK ? (remesa?.direccion ?? "") : remesaSesion;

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
        {HAY_POLLAR && !USAR_MOCK && (
          <button role="tab" aria-selected={via === "pollar"} onClick={() => setVia("pollar")}>
            Google
          </button>
        )}
        <button role="tab" aria-selected={via === "binance"} onClick={() => setVia("binance")}>
          Binance
        </button>
      </div>

      {via === "pollar" && HAY_POLLAR && !USAR_MOCK ? (
        <ProveedorPollar>
          <RecargaPollar familia={nombres.familia} remesa={direccionRemesa} totalAntes={remesa?.total ?? null} alRecargar={recargar} />
        </ProveedorPollar>
      ) : via === "billetera" ? (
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
            {hecho && <Listo texto={`Listo: recargaste ${dinero(hecho.monto)}. ${nombres.familia} ya lo ve.`} firma={hecho.firma} />}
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
            <li>Pega esta dirección del encargo de {nombres.familia} (cae directo en su bóveda):</li>
          </ol>
          {direccionRemesa && (
            <div className="qr-caja" style={{ marginTop: 14 }}>
              <CodigoQR texto={direccionRemesa} etiqueta="Código QR de la dirección del encargo" />
              <div style={{ display: "grid", gap: 8 }}>
                <Direccion valor={direccionRemesa} />
                <Boton variante="secundario" style={{ width: "auto" }} onClick={() => navigator.clipboard.writeText(direccionRemesa)}>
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

/** Pestaña Google: entra con Pollar y le paga a la remesa; la plata cae directo en la bóveda. */
function RecargaPollar({ familia, remesa, totalAntes, alRecargar }: { familia: string; remesa: string; totalAntes: bigint | null; alRecargar: () => Promise<unknown> }) {
  const [texto, setTexto] = useState("20,00");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [hecho, setHecho] = useState<{ monto: bigint; firma: string } | null>(null);
  const pollar = usePollarSolana(DEVNET.mint, hecho);
  const monto = leerMonto(texto);
  const alcanza = pollar.saldo === null || !monto || pollar.saldo >= monto;

  const enviar = async () => {
    if (!monto) return;
    setEnviando(true);
    setError(null);
    try {
      const firma = await pollar.recargar(remesa, monto);
      setHecho({ monto, firma });
      // La confirmación tarda unos segundos: se vuelve a leer la bóveda un poco después.
      setTimeout(() => void alRecargar(), 2500);
    } catch (e) {
      setError(e instanceof Error ? e : new Error(String(e)));
    } finally {
      setEnviando(false);
    }
  };

  if (pollar.error) return <Tarjeta>No se pudo conectar con Pollar. Revisa que esta página esté en sus orígenes permitidos.</Tarjeta>;
  if (!pollar.listo) return <Tarjeta>Conectando con Pollar…</Tarjeta>;

  if (!pollar.dentro) {
    return (
      <Tarjeta>
        <div style={{ display: "grid", gap: 14 }}>
          <div className="texto-2">
            Entra con tu cuenta de Google. Pollar te da una billetera sin claves ni frases, y la recarga cae directo en la
            bóveda de {familia}: un solo paso.
          </div>
          <BotonGoogle onClick={pollar.entrar} />
        </div>
      </Tarjeta>
    );
  }

  if (!pollar.direccion) {
    return (
      <Tarjeta>
        <div style={{ display: "grid", gap: 14 }}>
          <div className="texto-2">Tu cuenta de Pollar todavía no tiene billetera de Solana.</div>
          {!pollar.tieneBilletera && (
            <Boton variante="pollar" onClick={() => void pollar.crearBilletera()}>
              Crear billetera
            </Boton>
          )}
        </div>
      </Tarjeta>
    );
  }

  return (
    <Tarjeta>
      <div style={{ display: "grid", gap: 14 }}>
        <div className="fila">
          <span className="texto-2">Tu billetera Pollar</span>
          <Direccion valor={pollar.direccion} />
        </div>
        <div className="fila">
          <span className="texto-2">Tienes</span>
          <b>{pollar.saldo === null ? "…" : dinero(pollar.saldo)}</b>
        </div>
        <CampoMonto etiqueta="Monto en dólares" valor={texto} onChange={setTexto} />
        {totalAntes !== null && monto && (
          <div className="texto-2">
            La bóveda pasa de {dinero(totalAntes)} a {dinero(totalAntes + monto)}.
          </div>
        )}
        {!alcanza && <div className="cuadra cuadra--no">Tu billetera de Pollar no tiene suficiente USDC de prueba.</div>}
        <AvisoError error={error} />
        {hecho && <Listo texto={`Listo: recargaste ${dinero(hecho.monto)} con Google. ${familia} ya lo ve.`} firma={hecho.firma} />}
        <Boton variante="pollar" disabled={!monto || enviando || !alcanza} onClick={enviar}>
          {enviando ? "Recargando…" : `Recargar ${monto ? dinero(monto) : ""} con Pollar`}
        </Boton>
        <button type="button" className="salir" style={{ justifySelf: "center", fontSize: 15 }} onClick={pollar.salir}>
          Salir de Pollar
        </button>
      </div>
    </Tarjeta>
  );
}

/* ---------- Reglas (límites por bolsillo) ---------- */

export function Reglas() {
  const { cliente, billetera, nombres } = useSesion();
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
        Las pones una vez. {nombres.familia} paga sin pedirte permiso; tú solo ves el recibo. Cada bolsillo sirve en cualquier comercio registrado.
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
              <div className="texto-2">Reserva para salud, las 24 horas. Te avisa cuando {nombres.familia} la usa.</div>
            </div>
          </Tarjeta>
        </div>
      )}
    </>
  );
}

/* ---------- Retirar ---------- */

export function Retirar() {
  const { cliente, billetera, nombres } = useSesion();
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
        Saca la plata que {nombres.familia} no ha usado. Vuelve a tu billetera y deja de estar disponible para ella. La reserva de emergencia no se retira.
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
                <span className="texto-2">A {nombres.familia} le quedan</span>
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
