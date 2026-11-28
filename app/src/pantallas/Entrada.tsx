// Página de entrada: el gancho en 5 segundos, el botón a la demo en vivo y, abajo,
// los tres lados de la app para entrar a mano.

import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { reiniciarMock } from "@sdk";
import { Boton, Chip, Logo } from "../ui";
import { USAR_MOCK, useSesion, type Rol } from "../lib/sesion";
import { PieSolana } from "./comun";

const ROLES: { rol: Rol; titulo: string; detalle: string }[] = [
  { rol: "hijo", titulo: "Envío desde lejos", detalle: "Diego · Nueva York. Recarga, pone reglas y ve recibos." },
  { rol: "mama", titulo: "Soy la familia", detalle: "Rosa · Cuenca. Paga con QR y reparte en casa." },
  { rol: "comercio", titulo: "Tengo un comercio", detalle: "Farmacia Don Bosco. Cobra con QR." },
];

export default function Entrada() {
  const { entrar, cuenta } = useSesion();
  const ir = useNavigate();
  const [reiniciado, setReiniciado] = useState(false);

  return (
    <div className="entrada">
      <header className="entrada__barra">
        <Logo tam={30} />
        {!USAR_MOCK && cuenta !== undefined && (
          <Link className="entrada__entrar" to={cuenta ? "/cuenta/encargo" : "/cuenta/entrar"}>
            {cuenta ? `Hola, ${cuenta.usuario.nombre}` : "Entrar"}
          </Link>
        )}
      </header>
      <Chip tipo={USAR_MOCK ? "dinero" : "exito"}>{USAR_MOCK ? "Datos de prueba" : "En vivo en Solana devnet"}</Chip>

      <section className="entrada__hero">
        <h1 className="entrada__titulo">
          Mandas <span className="entrada__monto">$380</span> a tu mamá en Cuenca. Ves en qué se gastó cada centavo.
        </h1>
        <p className="entrada__sub">Ella paga con QR en un toque. Tú ves el recibo en vivo en Solana.</p>
        {USAR_MOCK ? (
          <Boton variante="familia" className="entrada__cta" onClick={() => ir("/demo")}>
            Ver demo en vivo
          </Boton>
        ) : (
          <div className="entrada__ctas">
            <Boton variante="familia" onClick={() => ir(cuenta ? "/cuenta/encargo" : "/cuenta/crear")}>
              {cuenta ? "Ir a mi encargo" : "Crear mi cuenta"}
            </Boton>
            <Boton variante="secundario" onClick={() => ir("/demo")}>
              Ver demo en vivo
            </Boton>
          </div>
        )}

        {/* Lo que ve Diego en Nueva York segundos después de que Rosa paga */}
        <div className="entrada__recibo" aria-label="Ejemplo de recibo">
          <div className="entrada__recibo-fila">
            <span>
              <b>Farmacia Don Bosco</b>
              <br />
              <span className="texto-2">Salud · Rosa pagó con QR · hace 3 s</span>
            </span>
            <span className="entrada__recibo-monto">$12,00</span>
          </div>
          <span className="entrada__recibo-sello">✓ Verificado en Solana</span>
        </div>
      </section>

      <section className="entrada__datos">
        <div>
          <span className="entrada__cifra">$7.729 M</span>
          <span className="texto-2">llegaron a Ecuador en remesas en 2025, récord histórico (Banco Central del Ecuador).</span>
        </div>
        <div>
          <span className="entrada__cifra">1 dólar = 1 dólar</span>
          <span className="texto-2">Ecuador está dolarizado desde el 2000: el dólar digital (USDC) es la misma plata que usa la familia, sin cambio de moneda.</span>
        </div>
      </section>

      <section className="entrada__roles">
        <h2 className="entrada__h2">{USAR_MOCK ? "O entra por tu lado" : "O pruébalo sin cuenta, con los datos de la demo"}</h2>
        {ROLES.map((r) => (
          <Boton
            key={r.rol}
            variante="secundario"
            style={{ flexDirection: "column", alignItems: "flex-start", textAlign: "left", padding: 18, minHeight: 88 }}
            onClick={() => {
              if (r.rol !== "comercio") return ir(`/${r.rol}/entrar`);
              entrar(r.rol);
              ir(`/${r.rol}`);
            }}
          >
            <span style={{ fontSize: 20 }}>{r.titulo}</span>
            <span className="texto-2" style={{ fontWeight: 400 }}>
              {r.detalle}
            </span>
          </Boton>
        ))}
        {USAR_MOCK && (
          <button
            type="button"
            className="salir"
            style={{ alignSelf: "center", fontSize: 15 }}
            onClick={() => {
              reiniciarMock();
              setReiniciado(true);
            }}
          >
            {reiniciado ? "Datos de la demo reiniciados" : "Reiniciar demo"}
          </button>
        )}
      </section>

      <PieSolana />
    </div>
  );
}
