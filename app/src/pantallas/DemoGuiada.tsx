// Demo guiada en pantalla dividida: Diego (hijo) a la izquierda y Rosa (mamá) a la
// derecha, cada uno en su propio iframe de la app. En devnet los dos leen la misma
// remesa, así que lo que paga Rosa aparece solo en el panel de Diego.
// En el celular se ve un lado a la vez y el paso elige cuál.

import { useState } from "react";
import { Link } from "react-router";
import { Boton, Iconos, Logo } from "../ui";
import { USAR_MOCK } from "../lib/sesion";

type Lado = "hijo" | "mama";

const PASOS: { lado: Lado; titulo: string; detalle: string }[] = [
  {
    lado: "hijo",
    titulo: "Diego pone las reglas",
    detalle: "Desde Nueva York recarga $380 y los reparte en bolsillos: salud, comida, escuela y libre. La plata queda en una bóveda en Solana, no en una cuenta nuestra.",
  },
  {
    lado: "mama",
    titulo: "Rosa paga con QR",
    detalle: "En Cuenca toca «Pagar con QR» y escanea el código de la farmacia. Un toque y una voz le confirma el pago.",
  },
  {
    lado: "hijo",
    titulo: "Diego lo ve en vivo",
    detalle: "El recibo aparece solo en su panel, con el sello «Verificado en Solana» que abre la transacción real.",
  },
  {
    lado: "mama",
    titulo: "Una tienda que no está en las reglas",
    detalle: "Si Rosa intenta pagar en una tienda no registrada, el programa lo rechaza en la cadena. Nadie tiene que confiar en la app.",
  },
];

const LADOS: Record<Lado, { nombre: string; lugar: string; ruta: string }> = {
  hijo: { nombre: "Diego", lugar: "Nueva York", ruta: "/hijo" },
  mama: { nombre: "Rosa", lugar: "Cuenca", ruta: "/mama?demo" },
};

export default function DemoGuiada() {
  const [paso, setPaso] = useState(0);
  const [ladoMovil, setLadoMovil] = useState<Lado>(PASOS[0].lado);
  const actual = PASOS[paso];

  const irAPaso = (n: number) => {
    setPaso(n);
    setLadoMovil(PASOS[n].lado);
  };

  return (
    <div className="demo">
      <header className="demo__barra">
        <Link to="/" className="salir" style={{ color: "var(--accion)" }}>
          {Iconos.volver}
          Inicio
        </Link>
        <Logo tam={26} />
      </header>

      <section className="demo__paso" aria-live="polite">
        <span className="demo__contador">
          {paso + 1}/{PASOS.length} · {LADOS[actual.lado].nombre}
        </span>
        <h1 className="demo__titulo">{actual.titulo}</h1>
        <p className="texto-2" style={{ margin: 0 }}>
          {actual.detalle}
        </p>
        <div className="demo__botones">
          <Boton variante="secundario" disabled={paso === 0} onClick={() => irAPaso(paso - 1)}>
            Anterior
          </Boton>
          {paso < PASOS.length - 1 ? (
            <Boton onClick={() => irAPaso(paso + 1)}>Siguiente</Boton>
          ) : (
            <Boton onClick={() => irAPaso(0)}>Empezar de nuevo</Boton>
          )}
        </div>
        {USAR_MOCK && <p className="demo__nota">Con datos de prueba cada lado tiene su propia copia; en devnet los dos ven la misma remesa.</p>}
      </section>

      <nav className="demo__pestanas" aria-label="Lado de la demo">
        {(Object.keys(LADOS) as Lado[]).map((l) => (
          <button key={l} type="button" aria-pressed={ladoMovil === l} onClick={() => setLadoMovil(l)}>
            {LADOS[l].nombre} · {LADOS[l].lugar}
          </button>
        ))}
      </nav>

      <div className="demo__telefonos">
        {(Object.keys(LADOS) as Lado[]).map((l) => (
          <figure
            key={l}
            className={`demo__telefono ${actual.lado === l ? "demo__telefono--activo" : ""} ${ladoMovil === l ? "" : "demo__telefono--oculto-movil"}`}
          >
            <figcaption>
              {LADOS[l].nombre} · {LADOS[l].lugar}
            </figcaption>
            <iframe src={LADOS[l].ruta} title={`App de ${LADOS[l].nombre}`} />
          </figure>
        ))}
      </div>
    </div>
  );
}
