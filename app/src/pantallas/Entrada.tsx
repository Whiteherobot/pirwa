// Web promocional de encargo (ruta /). Cuenta qué es y por qué importa, muestra la app real
// (capturas y el video de 60 s) y lleva a crear cuenta, entrar o la demo. Al final, los tres
// lados de la demo para probar sin cuenta.

import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { PROGRAM_ID, reiniciarMock } from "@sdk";
import { Logo } from "../ui";
import { USAR_MOCK, useSesion, type Rol } from "../lib/sesion";
import { recortar } from "../lib/formato";
import { PieSolana } from "./comun";
import "../estilos/landing.css";

const PROGRAMA = PROGRAM_ID.toBase58();
const tx = (firma: string) => `https://explorer.solana.com/tx/${firma}?cluster=devnet`;

const ROLES: { rol: Rol; titulo: string; detalle: string }[] = [
  { rol: "hijo", titulo: "Envío desde lejos", detalle: "Diego · Nueva York. Recarga, pone reglas y ve recibos." },
  { rol: "mama", titulo: "Soy la familia", detalle: "Rosa · Cuenca. Paga con QR y reparte en casa." },
  { rol: "comercio", titulo: "Tengo un comercio", detalle: "Farmacia Don Bosco. Cobra con QR." },
];

const PASOS = [
  {
    img: "/landing/diego-qr.jpg",
    alto: false,
    titulo: "Diego arma el encargo",
    texto: "Desde donde viva recarga dólares y los reparte en bolsillos: salud, escuela, comida y libre, más una reserva de emergencia. Invita a su mamá con un código QR.",
  },
  {
    img: "/landing/rosa-confirmar.jpg",
    alto: true,
    titulo: "Rosa paga con QR, en un toque",
    texto: "En la farmacia o el súper escanea el QR de la caja y paga. Una voz le confirma el pago y cuánto le queda. No tiene que pedirle permiso a nadie.",
  },
  {
    img: "/landing/diego-recibo.jpg",
    alto: false,
    titulo: "Diego ve el recibo en vivo",
    texto: "El pago aparece en su panel al instante, con el sello «Verificado en Solana» que abre la transacción real en el explorador.",
  },
  {
    img: "/landing/rosa-repartir.jpg",
    alto: true,
    titulo: "En casa, Rosa reparte para qué fue",
    texto: "Una compra en el súper puede ser comida y escuela a la vez. Rosa lo dice después, con calma, y Diego ve cómo va cada bolsillo.",
  },
];

const REGLAS = [
  ["Bolsillos con límite mensual", "Salud, escuela, comida y libre. Diego los pone una vez y los cambia cuando quiera."],
  ["Solo tiendas registradas", "Si la tienda no está registrada, el pago no pasa. Lo rechaza el programa, no la app, y el rechazo queda en la red."],
  ["Emergencia de salud 24 h", "Una reserva aparte que Rosa usa en farmacias a cualquier hora. Diego recibe el aviso; no tiene que aprobar."],
  ["La reserva no se toca", "Ni los pagos normales ni un retiro de Diego pueden llevarse la plata de emergencia."],
] as const;

const EN_RED = [
  ["Pago en la farmacia", "4E67quR2nwW1e4Kigtq2JkDE4zfBEcUmUyNGBn4CVQubWkKsrNmagPLetJgK5nVFsa7mu9iPLZBiqxVWp5jbtL7p"],
  ["Recarga con Google (Pollar)", "2FRb6VC7aF4KfQiFUF32BN4GuXayxLMEYVqeJvoSkNQrsYQTiC9nND5QaZdt24UDJzV5gYuKzGhw9WTn4d1aeFtg"],
  ["Rechazo: tienda no registrada", "46Ks61weaEJGqDKeGUB9ADPyyi15GxiunEsSuBRqP1ae7biCnt9bZ9bmatqoF3NGoQd7xjEomKU1wVfJUwxzidRo"],
  ["Emergencia de salud", "4w61A3ruqNj2amx94XvNkUF9p4WhaEYGTHMsu3GFgWpUEGyRhxpZxUGPsv5QNsSMLBTYjxLAnandDQiP2QpSPKNZ"],
] as const;

export default function Entrada() {
  const { entrar, cuenta } = useSesion();
  const ir = useNavigate();
  const [reiniciado, setReiniciado] = useState(false);
  const conCuentas = !USAR_MOCK;
  const principal = conCuentas ? (cuenta ? "/cuenta/encargo" : "/cuenta/crear") : "/demo";
  const textoPrincipal = conCuentas ? (cuenta ? "Ir a mi encargo" : "Crear mi cuenta") : "Ver demo en vivo";

  return (
    <div className="landing">
      {/* ---------- Barra ---------- */}
      <header className="l-barra">
        <nav className="l-barra__caja" aria-label="Secciones">
          <Link to="/" className="l-barra__logo" aria-label="encargo, inicio">
            <Logo tam={28} />
          </Link>
          <div className="l-barra__anclas">
            <a href="#como">Cómo funciona</a>
            <a href="#reglas">Reglas</a>
            <a href="#solana">En Solana</a>
          </div>
          <div className="l-barra__acciones">
            {conCuentas && cuenta !== undefined && (
              <Link className="l-enlace" to={cuenta ? "/cuenta/encargo" : "/cuenta/entrar"}>
                {cuenta ? `Hola, ${cuenta.usuario.nombre}` : "Entrar"}
              </Link>
            )}
            <Link className="l-boton l-boton--chico" to={principal}>
              {cuenta ? "Mi encargo" : conCuentas ? "Crear cuenta" : "Ver demo"}
            </Link>
          </div>
        </nav>
      </header>

      {/* ---------- Hero ---------- */}
      <section className="l-hero">
        <div className="l-hero__texto">
          <span className="l-pildora">
            <span className="l-punto" /> Remesas con presupuesto · verificado en Solana
          </span>
          <h1>
            Mandas <span className="l-dinero">$380</span> a tu mamá en Cuenca. Ves en qué se gastó cada centavo.
          </h1>
          <p className="l-hero__bajada">
            Ella paga con QR en un toque, sin pedirte permiso. Tú ves cada recibo en vivo, verificado en la red. Sin bancos de por medio y en dólares, como en Ecuador.
          </p>
          <div className="l-hero__ctas">
            <button type="button" className="l-boton" onClick={() => ir(principal)}>
              {textoPrincipal} <span aria-hidden="true">→</span>
            </button>
            <a className="l-boton l-boton--claro" href="#video">
              Ver el video de 1 minuto
            </a>
          </div>
          <dl className="l-cifras">
            <div>
              <dt>$7.729 M</dt>
              <dd>en remesas a Ecuador en 2025</dd>
            </div>
            <div>
              <dt>1 toque</dt>
              <dd>para pagar en la caja</dd>
            </div>
            <div>
              <dt>~2 s</dt>
              <dd>y el recibo ya está en Solana</dd>
            </div>
          </dl>
        </div>

        <div className="l-hero__escena" aria-label="La app de encargo en la laptop de Diego y el celular de Rosa">
          <div className="l-laptop">
            <img src="/landing/diego-recibo.jpg" alt="Panel de Diego con el recibo de la farmacia" />
          </div>
          <div className="l-celular">
            <img src="/landing/rosa-pagado.jpg" alt="Celular de Rosa: Listo, pagado $12,00" />
          </div>
          <div className="l-flotante l-flotante--recibo">
            <span>
              <b>Farmacia Don Bosco</b>
              <small>Salud · pagó con QR · hace 3 s</small>
            </span>
            <b className="l-monto">$12,00</b>
            <span className="l-sello">✓ Verificado en Solana</span>
          </div>
          <div className="l-flotante l-flotante--voz">🔊 «Listo, pagó doce dólares»</div>
        </div>
      </section>

      {/* ---------- Problema ---------- */}
      <section className="l-seccion l-problema">
        <div className="l-envoltura">
          <p className="l-ojo">El problema</p>
          <h2>La plata llega. Lo que no llega es la información.</h2>
          <div className="l-grilla l-grilla--3">
            <article className="l-tarjeta">
              <b className="l-tarjeta__cifra">$7.729 M</b>
              <p>
                llegaron a Ecuador en remesas en 2025, un récord: 18,2 % más que en 2024 y 22,3 millones de envíos (Banco Central del Ecuador).
              </p>
            </article>
            <article className="l-tarjeta">
              <b>Quien envía no ve nada</b>
              <p>Manda la plata desde Nueva York o Madrid y no sabe si fue para la medicina, la escuela o se perdió en el camino.</p>
            </article>
            <article className="l-tarjeta">
              <b>Controlar humilla</b>
              <p>Las apps que «controlan» el gasto hacen que la mamá pida permiso en la caja. Es lento y la deja mal frente a todos.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Video ---------- */}
      <section className="l-seccion l-video" id="video">
        <div className="l-envoltura">
          <p className="l-ojo l-ojo--claro">Mira encargo en un minuto</p>
          <h2>Cuentas reales, pagos reales, en vivo en Solana.</h2>
          <video src="/landing/encargo-promo.mp4" poster="/landing/promo-portada.jpg" controls playsInline preload="none" />
        </div>
      </section>

      {/* ---------- Cómo funciona ---------- */}
      <section className="l-seccion" id="como">
        <div className="l-envoltura">
          <p className="l-ojo">Cómo funciona</p>
          <h2>Pones las reglas una vez. Ella paga sin pedirte permiso.</h2>
          <ol className="l-pasos">
            {PASOS.map((p, i) => (
              <li key={p.titulo} className="l-paso">
                <div className={`l-paso__img ${p.alto ? "l-paso__img--celular" : ""}`}>
                  <img src={p.img} alt="" loading="lazy" />
                </div>
                <div className="l-paso__texto">
                  <span className="l-paso__numero">{i + 1}</span>
                  <h3>{p.titulo}</h3>
                  <p>{p.texto}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ---------- Para cada lado ---------- */}
      <section className="l-seccion l-lados">
        <div className="l-envoltura">
          <p className="l-ojo">Hecho para los tres lados</p>
          <h2>Cada quien ve solo lo que necesita.</h2>
          <div className="l-grilla l-grilla--3">
            <article className="l-tarjeta">
              <span className="l-etiqueta l-etiqueta--accion">Quien envía</span>
              <b>Control sin vigilar</b>
              <p>Recarga con su billetera o con su cuenta de Google gracias a Pollar, pone los bolsillos y ve cada recibo al instante. Puede retirar lo que no se use.</p>
            </article>
            <article className="l-tarjeta">
              <span className="l-etiqueta l-etiqueta--dinero">La familia</span>
              <b>Letra grande y una voz</b>
              <p>Rosa nunca ve «wallet» ni «USDC». Ve cuánto tiene para usar, paga con un toque y una voz de ElevenLabs le confirma cada pago.</p>
            </article>
            <article className="l-tarjeta">
              <span className="l-etiqueta l-etiqueta--exito">El comercio</span>
              <b>Cobra con un QR</b>
              <p>La farmacia escribe el monto, muestra el QR y recibe el pago en segundos, de cualquier familia que use encargo.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Reglas ---------- */}
      <section className="l-seccion" id="reglas">
        <div className="l-envoltura l-dos">
          <div>
            <p className="l-ojo">Reglas que pone el programa</p>
            <h2>No confíes en la app. Verifícalo en la red.</h2>
            <p className="l-parrafo">
              Las reglas viven en un programa de Solana, no en nuestros servidores. Ni nosotros podemos saltarlas: cada pago, rechazo y reparto es una transacción pública.
            </p>
            <div className="l-captura-celular">
              <img src="/landing/rosa-inicio.jpg" alt="Inicio de Rosa con sus bolsillos" loading="lazy" />
            </div>
          </div>
          <ul className="l-reglas">
            {REGLAS.map(([t, d]) => (
              <li key={t}>
                <span className="l-check" aria-hidden="true">✓</span>
                <span>
                  <b>{t}</b>
                  <small>{d}</small>
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------- En Solana ---------- */}
      <section className="l-seccion l-solana" id="solana">
        <div className="l-envoltura">
          <p className="l-ojo l-ojo--claro">Bajo el capó</p>
          <h2>Un programa Anchor en Solana devnet, abierto y probado.</h2>
          <div className="l-grilla l-grilla--2">
            <article className="l-tarjeta l-tarjeta--oscura">
              <b>Programa</b>
              <a className="l-mono" href={`https://explorer.solana.com/address/${PROGRAMA}?cluster=devnet`} target="_blank" rel="noreferrer">
                {PROGRAMA}
              </a>
              <ul className="l-lista">
                <li>La bóveda es la cuenta asociada (ATA) de la remesa, una PDA que solo el programa mueve.</li>
                <li>pay · reclassify · emergency_pay · fund · set_bolsillo · withdraw</li>
                <li>20 tests con LiteSVM · código abierto con licencia MIT</li>
              </ul>
            </article>
            <article className="l-tarjeta l-tarjeta--oscura">
              <b>Transacciones reales de la demo</b>
              <ul className="l-tx">
                {EN_RED.map(([t, firma]) => (
                  <li key={firma}>
                    <span>{t}</span>
                    <a className="l-mono" href={tx(firma)} target="_blank" rel="noreferrer">
                      {recortar(firma)} ↗
                    </a>
                  </li>
                ))}
              </ul>
            </article>
            <article className="l-tarjeta l-tarjeta--oscura">
              <b>Pollar</b>
              <p>Recarga con Google: Pollar le paga a la dirección de la remesa y la plata cae directo en la bóveda, en un solo paso y sin cripto a la vista.</p>
            </article>
            <article className="l-tarjeta l-tarjeta--oscura">
              <b>ElevenLabs</b>
              <p>La voz lee cada pago en español con los montos en palabras. La clave nunca llega al navegador; si la voz falla, usa la del teléfono.</p>
            </article>
          </div>
        </div>
      </section>

      {/* ---------- Ecuador ---------- */}
      <section className="l-seccion">
        <div className="l-envoltura l-ecuador">
          <b className="l-ecuador__cifra">1 dólar = 1 dólar</b>
          <p>
            Ecuador está dolarizado desde el 2000. El dólar digital (USDC) es la misma plata que usa la familia: sin tipo de cambio, sin conversiones y sin volatilidad. Hecho en Cuenca.
          </p>
        </div>
      </section>

      {/* ---------- CTA ---------- */}
      <section className="l-seccion">
        <div className="l-envoltura">
          <div className="l-cta">
            <div>
              <p className="l-ojo l-ojo--claro">Pruébalo con dos celulares</p>
              <h2>Crea tu cuenta, invita a tu familia con un QR y paga en la farmacia de la demo.</h2>
            </div>
            <div className="l-cta__botones">
              <button type="button" className="l-boton l-boton--blanco" onClick={() => ir(principal)}>
                {textoPrincipal} →
              </button>
              <Link className="l-boton l-boton--borde" to="/demo">
                Demo guiada en una pantalla
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ---------- Sin cuenta ---------- */}
      <section className="l-seccion l-sin-cuenta">
        <div className="l-envoltura">
          <h2 className="l-h3">{USAR_MOCK ? "Entra por tu lado" : "¿Solo quieres mirar? Entra con los datos de la demo"}</h2>
          <div className="l-grilla l-grilla--3">
            {ROLES.map((r) => (
              <button
                key={r.rol}
                type="button"
                className="l-rol"
                onClick={() => {
                  if (r.rol !== "comercio") return ir(`/${r.rol}/entrar`);
                  entrar(r.rol);
                  ir(`/${r.rol}`);
                }}
              >
                <b>{r.titulo}</b>
                <small>{r.detalle}</small>
              </button>
            ))}
          </div>
          {USAR_MOCK && (
            <button
              type="button"
              className="salir"
              style={{ marginTop: 12 }}
              onClick={() => {
                reiniciarMock();
                setReiniciado(true);
              }}
            >
              {reiniciado ? "Datos de la demo reiniciados" : "Reiniciar demo"}
            </button>
          )}
        </div>
      </section>

      {/* ---------- Pie ---------- */}
      <footer className="l-pie">
        <div className="l-envoltura l-pie__caja">
          <Logo tam={24} />
          <span>Remesas con presupuesto, en Solana. Hecho en Cuenca, Ecuador, para el Dev3pack Global Hackathon 2026.</span>
          <a href="https://github.com/Whiteherobot/remesa" target="_blank" rel="noreferrer">
            Código en GitHub
          </a>
        </div>
        <PieSolana />
      </footer>
    </div>
  );
}
