// Hoja "¿Para qué fue?": la mamá reparte un pago entre bolsillos.
// Avisa en vivo si cuadra y qué parte sale de Libre por no caber en un bolsillo.

import { useState } from "react";
import { BOLSILLOS, ErrorRemesa, type Bolsillo, type Recibo, type Remesa, type Splits } from "@sdk";
import { useSesion } from "../../lib/sesion";
import { dinero, leerMonto } from "../../lib/formato";
import { desbordes, hashArchivo, sumar } from "../../lib/reparto";
import { AvisoError, Boton, Hoja, NOMBRE_BOLSILLO } from "../../ui";
import { mensajeDeFallo } from "./Confirmar";

const aTexto = (m: bigint) => (m ? dinero(m).replace("$", "") : "");

export default function HojaRepartir({
  recibo,
  nombre,
  sugerido,
  remesa,
  alCerrar,
  alGuardar,
}: {
  recibo: Recibo | null;
  nombre: string;
  sugerido?: Bolsillo;
  remesa: Remesa | null;
  alCerrar: () => void;
  alGuardar: () => void;
}) {
  return (
    <Hoja abierta={recibo !== null} alCerrar={alCerrar}>
      {recibo && remesa && (
        // key: el formulario se reinicia al abrir otro recibo
        <Formulario key={recibo.id} recibo={recibo} nombre={nombre} sugerido={sugerido} remesa={remesa} alGuardar={alGuardar} />
      )}
    </Hoja>
  );
}

function Formulario({
  recibo,
  nombre,
  sugerido,
  remesa,
  alGuardar,
}: {
  recibo: Recibo;
  nombre: string;
  sugerido?: Bolsillo;
  remesa: Remesa;
  alGuardar: () => void;
}) {
  const { cliente } = useSesion();
  // Arranca en 0: ella escribe cuánto fue para cada cosa. Si fue todo para una sola,
  // está el atajo "¿Fue todo para…? Sí" en Mis pagos.
  const [textos, setTextos] = useState<Record<Bolsillo, string>>({ salud: "", escuela: "", comida: "", libre: "" });
  const [factura, setFactura] = useState<{ nombre: string; hash: string } | null>(null);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const splits: Splits = {};
  const invalidos = new Set<Bolsillo>();
  for (const b of BOLSILLOS) {
    if (!textos[b].trim()) continue;
    const m = leerMonto(textos[b]);
    if (m === null) invalidos.add(b);
    else if (m > 0n) splits[b] = m;
  }
  const suma = sumar(splits);
  const cuadra = invalidos.size === 0 && suma === recibo.monto;
  const fuera = desbordes(remesa, splits);
  const aLibre = fuera.reduce((a, d) => a + d.exceso, 0n);

  const guardar = async () => {
    setGuardando(true);
    setError(null);
    try {
      await cliente.reclassify(recibo.id, splits, factura?.hash);
      alGuardar();
    } catch (e) {
      setError(e instanceof ErrorRemesa ? e : new Error(mensajeDeFallo(e)));
      setGuardando(false);
    }
  };

  return (
    <>
      <div className="fila" style={{ alignItems: "baseline" }}>
        <b style={{ fontSize: 22 }}>{nombre}</b>
        <b className="monto" style={{ fontSize: 26 }}>
          {dinero(recibo.monto)}
        </b>
      </div>

      {sugerido && (
        <Boton
          variante="secundario"
          style={{ minHeight: 48, fontSize: 18 }}
          onClick={() => setTextos({ salud: "", escuela: "", comida: "", libre: "", [sugerido]: aTexto(recibo.monto) })}
        >
          Todo para {NOMBRE_BOLSILLO[sugerido].toLowerCase()}
        </Boton>
      )}
      <div className="reparto">
        {BOLSILLOS.map((b) => (
          <label key={b} style={{ display: "contents" }}>
            <b className={`color-${b}`}>{NOMBRE_BOLSILLO[b]}</b>
            <input
              inputMode="decimal"
              placeholder="0,00"
              aria-label={`Monto ${NOMBRE_BOLSILLO[b]}`}
              aria-invalid={invalidos.has(b)}
              value={textos[b]}
              onChange={(e) => setTextos({ ...textos, [b]: e.target.value })}
            />
          </label>
        ))}
      </div>

      <div className={`cuadra ${cuadra ? "cuadra--si" : "cuadra--no"}`} role="status">
        {invalidos.size > 0
          ? "Revise los montos: use números como 2,50."
          : cuadra
            ? `Cuadra: ${dinero(suma)} de ${dinero(recibo.monto)}`
            : suma < recibo.monto
              ? `Faltan ${dinero(recibo.monto - suma)} para llegar a ${dinero(recibo.monto)}`
              : `Sobran ${dinero(suma - recibo.monto)}: el pago fue de ${dinero(recibo.monto)}`}
      </div>

      {cuadra && fuera.length > 0 && (
        <div className="cuadra cuadra--no">
          {fuera.map((d) => (
            <div key={d.bolsillo}>
              A {NOMBRE_BOLSILLO[d.bolsillo].toLowerCase()} solo le quedan {dinero(d.queda)}: {dinero(d.exceso)} salen de su plata libre.
            </div>
          ))}
          <div>
            Plata libre: {dinero(remesa.bolsillos.libre.limite - remesa.bolsillos.libre.gastado)} → quedan{" "}
            {dinero(remesa.bolsillos.libre.limite - remesa.bolsillos.libre.gastado - aLibre - (splits.libre ?? 0n))}
          </div>
        </div>
      )}

      <label className="boton boton--secundario" style={{ minHeight: 52, fontWeight: 600, fontSize: 17 }}>
        {factura ? `Factura guardada ✓ (${factura.nombre})` : "Foto de la factura (opcional)"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          hidden
          onChange={async (e) => {
            const archivo = e.target.files?.[0];
            if (archivo) setFactura({ nombre: archivo.name, hash: await hashArchivo(archivo) });
          }}
        />
      </label>

      <AvisoError error={error} />
      <Boton variante="confirmar" style={{ minHeight: 64, fontSize: 21, borderRadius: 18 }} disabled={!cuadra || guardando} onClick={guardar}>
        {guardando ? "Guardando…" : "Guardar reparto"}
      </Boton>
    </>
  );
}
