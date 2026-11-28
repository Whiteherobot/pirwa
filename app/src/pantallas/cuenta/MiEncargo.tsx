// Mi encargo: acompaña a cada lado hasta que el encargo queda activo en Solana.
//   Quien envía: nombra a su familiar → le muestra el QR de invitación → cuando acepta,
//                crea la remesa y la recarga desde aquí (firma el servidor con su llave).
//   La familia:  espera la invitación (o escribe el código) → espera a que se cree.

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Navigate, useNavigate } from "react-router";
import { PublicKey } from "@solana/web3.js";
import { usd } from "@sdk";
import { activarEncargo, aceptarInvitacion, asegurarFondos, invitarFamilia, linkInvitacion, type VistaCuenta } from "../../lib/cuenta";
import { conexion, useSesion } from "../../lib/sesion";
import { AvisoError, Boton } from "../../ui";
import { MarcoCuenta, Progreso, type EstadoPaso as EstadoViaje } from "./Marco";
import { CodigoQR } from "../hijo/comun";
import { BotonSalir } from "../comun";

const aError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

// Encargo inicial: los bolsillos y la recarga de la historia (se cambian luego en Reglas y Recargar).
const LIMITES = { salud: usd(60), escuela: usd(80), comida: usd(100), libre: usd(40) };
const EMERGENCIA = usd(100);
const RECARGA = usd(380);

/** Mientras se espera al otro lado, vuelve a leer la cuenta cada 3 s. */
function useEsperar(activo: boolean) {
  const { refrescarCuenta } = useSesion();
  useEffect(() => {
    if (!activo) return;
    const t = setInterval(() => void refrescarCuenta().catch(() => {}), 3000);
    return () => clearInterval(t);
  }, [activo, refrescarCuenta]);
}

export default function MiEncargo() {
  const { cuenta } = useSesion();
  if (cuenta === undefined) return null;
  if (!cuenta) return <Navigate to="/cuenta/entrar" replace />;
  if (cuenta.encargo?.estado === "activo") return <Navigate to={cuenta.usuario.rol === "envia" ? "/hijo" : "/mama"} replace />;

  const viaje = <ProgresoEncargo cuenta={cuenta} />;
  return (
    <MarcoCuenta lado={viaje}>
      <div className="fila">
        <span className="texto-2">
          Hola, <b>{cuenta.usuario.nombre}</b>
        </span>
        <BotonSalir />
      </div>
      {cuenta.usuario.rol === "envia" ? <LadoQueEnvia cuenta={cuenta} /> : <LadoFamilia cuenta={cuenta} />}
      <div className="solo-movil marco__viaje-movil">{viaje}</div>
    </MarcoCuenta>
  );
}

/** Dónde va el encargo, de principio a fin: lo que ya pasó, lo que pasa ahora y lo que falta. */
function ProgresoEncargo({ cuenta }: { cuenta: VistaCuenta }) {
  const e = cuenta.encargo;
  const estado = (hecho: boolean, ahora: boolean): EstadoViaje => (hecho ? "hecho" : ahora ? "ahora" : "pendiente");
  if (cuenta.usuario.rol === "envia") {
    const fam = e?.nombreFamilia ?? "tu familiar";
    return (
      <Progreso
        titulo={e ? `El encargo de ${fam}` : "Tu encargo"}
        pasos={[
          { texto: "Creaste tu cuenta", detalle: "Con tu billetera de Solana lista.", estado: "hecho" },
          { texto: `Invitas a ${fam}`, detalle: "Le muestras un código QR o le mandas el link.", estado: estado(Boolean(e), !e) },
          { texto: `${fam} crea su cuenta`, detalle: "Escanea el QR con la cámara de su celular.", estado: estado(e?.estado === "por_crear" || e?.estado === "activo", e?.estado === "invitado") },
          { texto: "Se crea en Solana y se recarga", detalle: "La bóveda con $380 y sus bolsillos.", estado: estado(e?.estado === "activo", e?.estado === "por_crear") },
          { texto: "Ves cada recibo en vivo", detalle: `${fam} paga con QR en un toque.`, estado: "pendiente" },
        ]}
      />
    );
  }
  const hijo = e?.nombreHijo ?? "tu familiar";
  return (
    <Progreso
      titulo="Tu encargo"
      pasos={[
        { texto: "Creaste tu cuenta", estado: "hecho" },
        { texto: `Te unes al encargo de ${hijo}`, detalle: "Con su código QR o el código que te mandó.", estado: estado(Boolean(e), !e) },
        { texto: `${hijo} lo crea en Solana`, detalle: "Tu plata queda en una bóveda segura.", estado: estado(e?.estado === "activo", e?.estado === "por_crear") },
        { texto: "Pagas con QR en un toque", detalle: "Y en casa repartes para qué fue.", estado: "pendiente" },
      ]}
    />
  );
}

/* ---------- Quien envía ---------- */

function LadoQueEnvia({ cuenta }: { cuenta: VistaCuenta }) {
  const e = cuenta.encargo;
  if (!e) return <Invitar nombre={cuenta.usuario.nombre} />;
  if (e.estado === "invitado") return <EsperandoFamilia cuenta={cuenta} />;
  return <CrearEnSolana cuenta={cuenta} />;
}

function Invitar({ nombre }: { nombre: string }) {
  const { usarCuenta } = useSesion();
  const [familiar, setFamiliar] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      usarCuenta(await invitarFamilia(familiar));
    } catch (e) {
      setError(aError(e));
      setEnviando(false);
    }
  };
  return (
    <form onSubmit={enviar} style={{ display: "grid", gap: 14 }}>
      <h1 className="pantalla__titulo">Hola, {nombre}. ¿A quién le mandas plata?</h1>
      <p className="texto-2" style={{ margin: 0 }}>
        Le vas a mostrar un código QR. Lo escanea con su celular, crea su cuenta y el encargo queda listo.
      </p>
      <label className="campo">
        Nombre de tu familiar
        <input value={familiar} onChange={(ev) => setFamiliar(ev.target.value)} placeholder="Rosa" required />
      </label>
      <AvisoError error={error} />
      <Boton variante="familia" type="submit" disabled={enviando}>
        {enviando ? "Creando la invitación…" : "Crear invitación"}
      </Boton>
    </form>
  );
}

function EsperandoFamilia({ cuenta }: { cuenta: VistaCuenta }) {
  const e = cuenta.encargo!;
  useEsperar(true);
  const link = linkInvitacion(e.codigo);
  const [copiado, setCopiado] = useState(false);
  const mensaje = `${cuenta.usuario.nombre} te invitó a Pirwa: ${link}`;
  return (
    <>
      <h1 className="pantalla__titulo">Que {e.nombreFamilia} escanee este código</h1>
      <p className="texto-2" style={{ margin: 0 }}>
        Con la cámara de su celular. Se abre Pirwa, crea su cuenta y listo.
      </p>
      <div className="qr-cobro">
        <CodigoQR texto={link} etiqueta={`Código QR de invitación para ${e.nombreFamilia}`} />
        <div className="texto-2">
          o con el código <b className="direccion" style={{ fontSize: 18 }}>{e.codigo}</b>
        </div>
        <span className="esperando">Esperando a que {e.nombreFamilia} acepte…</span>
      </div>
      <div style={{ display: "grid", gap: 10, gridTemplateColumns: "1fr 1fr" }}>
        <Boton
          variante="secundario"
          onClick={async () => {
            await navigator.clipboard.writeText(link);
            setCopiado(true);
          }}
        >
          {copiado ? "Link copiado" : "Copiar link"}
        </Boton>
        <Boton variante="secundario" onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(mensaje)}`, "_blank")}>
          Enviar por WhatsApp
        </Boton>
      </div>
    </>
  );
}

type EstadoPaso = "pendiente" | "haciendo" | "hecho";

function CrearEnSolana({ cuenta }: { cuenta: VistaCuenta }) {
  const e = cuenta.encargo!;
  const { cliente, direccionRemesa, usarCuenta } = useSesion();
  const ir = useNavigate();
  const [pasos, setPasos] = useState<EstadoPaso[]>(["pendiente", "pendiente", "pendiente"]);
  const [error, setError] = useState<Error | null>(null);
  const [intento, setIntento] = useState(0);
  const corriendo = useRef(false);

  useEffect(() => {
    if (corriendo.current) return;
    corriendo.current = true;
    const marcar = (i: number, estado: EstadoPaso) => setPasos((p) => p.map((x, j) => (j === i ? estado : x)));
    (async () => {
      setError(null);
      try {
        // 1. Crear la remesa (si un intento anterior ya la creó, se salta).
        marcar(0, "haciendo");
        if (!(await conexion.getAccountInfo(new PublicKey(direccionRemesa)))) await cliente.crearRemesa(LIMITES, EMERGENCIA);
        marcar(0, "hecho");
        // 2. Primera recarga (solo si la bóveda está vacía, para no recargar dos veces).
        marcar(1, "haciendo");
        if ((await cliente.getRemesa()).total === 0n) {
          await asegurarFondos(); // por si el grifo no le dio USDC al registrarse
          await cliente.fund(RECARGA);
        }
        marcar(1, "hecho");
        // 3. El servidor comprueba en la cadena y marca el encargo activo.
        marcar(2, "haciendo");
        const c = await activarEncargo();
        marcar(2, "hecho");
        usarCuenta(c);
        ir("/hijo", { replace: true });
      } catch (err) {
        setError(aError(err));
      } finally {
        corriendo.current = false;
      }
    })();
  }, [intento, cliente, direccionRemesa, usarCuenta, ir]);

  const textos = [
    `Crear el encargo de ${e.nombreFamilia} en Solana`,
    "Recargar $380 en su bóveda",
    "Comprobar que quedó en la red",
  ];
  return (
    <>
      <h1 className="pantalla__titulo">{e.nombreFamilia} aceptó. Armando su encargo…</h1>
      <ol className="pasos-solana">
        {textos.map((t, i) => (
          <li key={t} className={`paso paso--${pasos[i]}`}>
            <span className="paso__marca" aria-hidden="true">
              {pasos[i] === "hecho" ? "✓" : pasos[i] === "haciendo" ? "…" : i + 1}
            </span>
            {t}
          </li>
        ))}
      </ol>
      <p className="texto-2" style={{ margin: 0 }}>
        Bolsillos iniciales: salud $60, escuela $80, comida $100, libre $40 y $100 de emergencia. Los cambias después en Reglas.
      </p>
      <AvisoError error={error} />
      {error && (
        <Boton variante="familia" onClick={() => setIntento((n) => n + 1)}>
          Intentar de nuevo
        </Boton>
      )}
    </>
  );
}

/* ---------- La familia ---------- */

function LadoFamilia({ cuenta }: { cuenta: VistaCuenta }) {
  const e = cuenta.encargo;
  useEsperar(Boolean(e));
  if (e) {
    return (
      <div style={{ display: "grid", gap: 16 }}>
        <h1 className="pantalla__titulo" style={{ fontSize: 34 }}>
          Ya casi está.
        </h1>
        <p className="texto-familia" style={{ margin: 0 }}>
          {e.nombreHijo} está armando tu encargo. En unos segundos vas a ver tu plata aquí.
        </p>
        <span className="esperando" style={{ alignSelf: "flex-start" }}>
          Creando en Solana…
        </span>
      </div>
    );
  }
  return <SinInvitacion nombre={cuenta.usuario.nombre} />;
}

function SinInvitacion({ nombre }: { nombre: string }) {
  const { usarCuenta } = useSesion();
  const [codigo, setCodigo] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      usarCuenta(await aceptarInvitacion(codigo));
    } catch (err) {
      setError(aError(err));
      setEnviando(false);
    }
  };
  return (
    <form onSubmit={enviar} style={{ display: "grid", gap: 14 }}>
      <h1 className="pantalla__titulo">Hola, {nombre}.</h1>
      <p className="texto-familia" style={{ margin: 0 }}>
        Todavía no tienes un encargo. Pídele a tu familiar que te muestre su código QR, o escribe el código que te mandó.
      </p>
      <label className="campo texto-mama">
        Código de invitación
        <input value={codigo} onChange={(ev) => setCodigo(ev.target.value.toUpperCase())} placeholder="ABCD2345" autoCapitalize="characters" required />
      </label>
      <AvisoError error={error} />
      <Boton variante="familia" type="submit" disabled={enviando}>
        {enviando ? "Uniéndome…" : "Unirme al encargo"}
      </Boton>
    </form>
  );
}
