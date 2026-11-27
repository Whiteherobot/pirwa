// Mamá · Mis pagos: lo que falta repartir y lo ya repartido.
// "Sí" reparte todo al bolsillo del comercio con un toque; "Repartir" abre la hoja.
// /mama/pagos?r=<id> abre la hoja de ese recibo (viene de "Repartir ahora").

import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { BOLSILLOS, ErrorRemesa, type Bolsillo, type Comercio, type Recibo } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { cuando, dinero } from "../../lib/formato";
import { diasParaRepartir } from "../../lib/reparto";
import { AvisoError, Boton, NOMBRE_BOLSILLO } from "../../ui";
import HojaRepartir from "./HojaRepartir";
import { mensajeDeFallo } from "./Confirmar";

export default function MisPagos() {
  const { cliente } = useSesion();
  const [params, setParams] = useSearchParams();
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [errorAccion, setErrorAccion] = useState<Error | null>(null);

  const { datos, error, cargando, recargar } = useCarga(async () => {
    const [remesa, recibos] = await Promise.all([cliente.getRemesa(), cliente.listRecibos()]);
    const direcciones = [...new Set(recibos.map((r) => r.comercio))];
    const lista = await Promise.all(direcciones.map((d) => cliente.getComercio(d)));
    const comercios = new Map<string, Comercio | null>(direcciones.map((d, i) => [d, lista[i]]));
    return { remesa, recibos: [...recibos].sort((a, b) => b.fecha - a.fecha), comercios };
  }, [cliente]);

  const nombre = (r: Recibo) => datos?.comercios.get(r.comercio)?.nombre ?? "Comercio";
  const categoria = (r: Recibo) => datos?.comercios.get(r.comercio)?.categoria;
  const abierto = datos?.recibos.find((r) => r.id === params.get("r") && r.estado === "por_repartir") ?? null;
  const abrir = (r: Recibo) => setParams({ r: r.id }, { replace: true });
  const cerrar = () => setParams({}, { replace: true });

  const todoA = async (r: Recibo, b: Bolsillo) => {
    setOcupado(r.id);
    setErrorAccion(null);
    try {
      await cliente.reclassify(r.id, { [b]: r.monto });
      await recargar();
    } catch (e) {
      setErrorAccion(e instanceof ErrorRemesa ? e : new Error(mensajeDeFallo(e)));
    } finally {
      setOcupado(null);
    }
  };

  const pendientes = datos?.recibos.filter((r) => r.estado === "por_repartir") ?? [];
  const hechos = datos?.recibos.filter((r) => r.estado === "repartido") ?? [];

  return (
    <>
      <h1 className="pantalla__titulo" style={{ fontSize: 32 }}>
        Mis pagos
      </h1>
      <AvisoError error={error ?? errorAccion} />
      {cargando && !datos && <p className="texto-2">Cargando…</p>}

      {datos && (
        <>
          <div className="seccion" style={{ color: "var(--dinero)" }}>
            Por repartir ({pendientes.length})
          </div>
          {pendientes.length === 0 && <p className="texto-2" style={{ margin: 0 }}>No tiene pagos por repartir.</p>}
          {pendientes.map((r) => {
            const cat = categoria(r);
            const dias = diasParaRepartir(r.fecha);
            return (
              <div key={r.id} className="pago-pendiente">
                <div className="fila" style={{ alignItems: "baseline" }}>
                  <b style={{ fontSize: 20 }}>{nombre(r)}</b>
                  <b className="monto" style={{ fontSize: 24 }}>
                    {dinero(r.monto)}
                  </b>
                </div>
                <div className="texto-2 texto-mama">
                  {cuando(r.fecha)} · {dias > 0 ? `le quedan ${dias} ${dias === 1 ? "día" : "días"}` : "si no reparte, sale de Libre"}
                </div>
                {cat && cat !== "libre" ? (
                  <>
                    <div style={{ fontSize: 18 }}>¿Fue todo para {NOMBRE_BOLSILLO[cat].toLowerCase()}?</div>
                    <div className="dos-botones">
                      <Boton variante="confirmar" style={{ minHeight: 52, fontSize: 19, borderRadius: 14 }} disabled={ocupado !== null} onClick={() => todoA(r, cat)}>
                        {ocupado === r.id ? "Guardando…" : "Sí"}
                      </Boton>
                      <Boton variante="borde" style={{ minHeight: 52, fontSize: 19, borderRadius: 14 }} disabled={ocupado !== null} onClick={() => abrir(r)}>
                        Repartir
                      </Boton>
                    </div>
                  </>
                ) : (
                  <Boton variante="pago" style={{ minHeight: 56, fontSize: 19, borderRadius: 14 }} disabled={ocupado !== null} onClick={() => abrir(r)}>
                    ¿Para qué fue?
                  </Boton>
                )}
              </div>
            );
          })}

          <div className="seccion">Ya repartidos</div>
          {hechos.length === 0 && <p className="texto-2" style={{ margin: 0 }}>Todavía no hay pagos repartidos.</p>}
          {hechos.map((r) => (
            <div key={r.id} className="pago-hecho">
              <span style={{ fontSize: 18 }}>
                {nombre(r)}
                <br />
                <span style={{ fontWeight: 600, fontSize: 18 }}>
                  {r.emergencia ? (
                    <span className="color-emergencia">Emergencia</span>
                  ) : (
                    BOLSILLOS.filter((b) => r.splits?.[b])
                      .map((b) => (
                        <span key={b} className={`color-${b}`}>
                          {NOMBRE_BOLSILLO[b]}
                          {Object.values(r.splits ?? {}).filter(Boolean).length > 1 ? ` ${dinero(r.splits![b]!)}` : ""}
                        </span>
                      ))
                      .reduce<ReactNode[]>((acc, el, i) => (i ? [...acc, " · ", el] : [el]), [])
                  )}
                </span>
                {r.facturaHash && <span className="texto-2" style={{ fontSize: 18 }}> · con factura</span>}
              </span>
              <b className="monto" style={{ fontSize: 20 }}>
                {dinero(r.monto)}
              </b>
            </div>
          ))}
        </>
      )}

      <HojaRepartir
        recibo={abierto}
        nombre={abierto ? nombre(abierto) : ""}
        sugerido={abierto ? categoria(abierto) : undefined}
        remesa={datos?.remesa ?? null}
        alCerrar={cerrar}
        alGuardar={async () => {
          cerrar();
          await recargar();
        }}
      />
    </>
  );
}
