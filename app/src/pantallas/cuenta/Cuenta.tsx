// Cuentas: crear cuenta, entrar e invitación. La llave de Solana de cada cuenta la crea y
// guarda (cifrada) el servidor; aquí solo hay correo, contraseña, nombre y rol.

import { useEffect, useState, type FormEvent } from "react";
import { Link, Navigate, useNavigate, useParams, useSearchParams } from "react-router";
import { aceptarInvitacion, entrarCuenta, registrar, verInvitacion, type Invitacion, type RolCuenta } from "../../lib/cuenta";
import { useSesion } from "../../lib/sesion";
import { AvisoError, Boton } from "../../ui";
import { ComoFunciona, MarcoCuenta } from "./Marco";

const aError = (e: unknown) => (e instanceof Error ? e : new Error(String(e)));

function useInvitacion(codigo: string | null) {
  const [inv, setInv] = useState<Invitacion | null>(null);
  const [error, setError] = useState<Error | null>(null);
  useEffect(() => {
    if (!codigo) return;
    verInvitacion(codigo).then(setInv, (e) => setError(aError(e)));
  }, [codigo]);
  return { inv, error };
}

function TarjetaInvitacion({ inv }: { inv: Invitacion }) {
  return (
    <div className="tarjeta" style={{ background: "var(--accion-suave)", borderColor: "transparent" }}>
      <b style={{ fontSize: 19 }}>{inv.nombreHijo} te invitó a encargo</b>
      <div className="texto-2" style={{ marginTop: 6 }}>
        Te va a mandar plata para tus gastos. Pagas con QR en un toque y {inv.nombreHijo} ve el recibo.
      </div>
    </div>
  );
}

/* ---------- Crear cuenta ---------- */

export function CrearCuenta() {
  const [params] = useSearchParams();
  const codigo = params.get("invitacion");
  const { inv, error: errorInv } = useInvitacion(codigo);
  const { usarCuenta } = useSesion();
  const ir = useNavigate();
  const [nombre, setNombre] = useState("");
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [rol, setRol] = useState<RolCuenta | null>(codigo ? "familia" : null);
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Con invitación, el nombre ya lo escribió quien invita.
  useEffect(() => {
    if (inv && !nombre) setNombre(inv.nombreFamilia);
  }, [inv, nombre]);

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    if (!rol) return setError(new Error("Elige si envías o recibes plata."));
    setEnviando(true);
    setError(null);
    try {
      let c = await registrar({ nombre, email, clave, rol });
      if (codigo) c = await aceptarInvitacion(codigo);
      usarCuenta(c);
      ir("/cuenta/encargo", { replace: true });
    } catch (e) {
      setError(aError(e));
      setEnviando(false);
    }
  };

  return (
    <MarcoCuenta>
      <h1 className="pantalla__titulo">Crea tu cuenta</h1>
      {inv && <TarjetaInvitacion inv={inv} />}
      <AvisoError error={errorInv} />
      <form onSubmit={enviar} style={{ display: "grid", gap: 14 }}>
        {!codigo && (
          <div style={{ display: "grid", gap: 10 }}>
            <span className="texto-2">¿Qué vas a hacer con encargo?</span>
            {(
              [
                ["envia", "Envío plata a mi familia", "Recargas, pones reglas y ves cada recibo."],
                ["familia", "Recibo plata de mi familia", "Pagas con QR y repartes en casa."],
              ] as const
            ).map(([r, titulo, detalle]) => (
              <button
                key={r}
                type="button"
                className={`boton boton--secundario opcion ${rol === r ? "opcion--elegida" : ""}`}
                aria-pressed={rol === r}
                onClick={() => setRol(r)}
              >
                <span style={{ fontSize: 18 }}>{titulo}</span>
                <span className="texto-2" style={{ fontWeight: 400 }}>
                  {detalle}
                </span>
              </button>
            ))}
          </div>
        )}
        <label className="campo">
          Tu nombre
          <input value={nombre} onChange={(e) => setNombre(e.target.value)} autoComplete="given-name" required />
        </label>
        <label className="campo">
          Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="campo">
          Contraseña (6 o más)
          <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="new-password" minLength={6} required />
        </label>
        <AvisoError error={error} />
        <Boton variante="familia" type="submit" disabled={enviando}>
          {enviando ? "Creando tu cuenta y tu billetera…" : "Crear cuenta"}
        </Boton>
      </form>
      <p className="texto-2" style={{ textAlign: "center", margin: 0 }}>
        ¿Ya tienes cuenta? <Link to={`/cuenta/entrar${codigo ? `?invitacion=${codigo}` : ""}`}>Entrar</Link>
      </p>
      <p className="marco__nota">Tu billetera de Solana se crea sola, sin claves ni frases. En la red de prueba viene con saldo.</p>
    </MarcoCuenta>
  );
}

/* ---------- Entrar ---------- */

export function EntrarCuenta() {
  const [params] = useSearchParams();
  const codigo = params.get("invitacion");
  const { inv } = useInvitacion(codigo);
  const { usarCuenta } = useSesion();
  const ir = useNavigate();
  const [email, setEmail] = useState("");
  const [clave, setClave] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const enviar = async (ev: FormEvent) => {
    ev.preventDefault();
    setEnviando(true);
    setError(null);
    try {
      let c = await entrarCuenta(email, clave);
      if (codigo && c.usuario.rol === "familia" && !c.encargo) c = await aceptarInvitacion(codigo);
      usarCuenta(c);
      ir("/cuenta/encargo", { replace: true });
    } catch (e) {
      setError(aError(e));
      setEnviando(false);
    }
  };

  return (
    <MarcoCuenta>
      <h1 className="pantalla__titulo">Entrar</h1>
      {inv && <TarjetaInvitacion inv={inv} />}
      <form onSubmit={enviar} style={{ display: "grid", gap: 14 }}>
        <label className="campo">
          Correo
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" required />
        </label>
        <label className="campo">
          Contraseña
          <input type="password" value={clave} onChange={(e) => setClave(e.target.value)} autoComplete="current-password" required />
        </label>
        <AvisoError error={error} />
        <Boton variante="familia" type="submit" disabled={enviando}>
          {enviando ? "Entrando…" : "Entrar"}
        </Boton>
      </form>
      <p className="texto-2" style={{ textAlign: "center", margin: 0 }}>
        ¿No tienes cuenta? <Link to={`/cuenta/crear${codigo ? `?invitacion=${codigo}` : ""}`}>Crear una</Link>
      </p>
    </MarcoCuenta>
  );
}

/* ---------- Invitación (lo que abre el QR en el celular de la familia) ---------- */

export function AbrirInvitacion() {
  const { codigo = "" } = useParams();
  const { inv, error } = useInvitacion(codigo);
  const { cuenta, usarCuenta } = useSesion();
  const ir = useNavigate();
  const [aceptando, setAceptando] = useState(false);
  const [errorAceptar, setErrorAceptar] = useState<Error | null>(null);

  if (cuenta?.encargo) return <Navigate to="/cuenta/encargo" replace />;
  const puedeAceptarYa = cuenta?.usuario.rol === "familia";

  return (
    <MarcoCuenta>
      <div style={{ display: "grid", gap: 18 }}>
        <AvisoError error={error} />
        {inv && inv.estado !== "invitado" && (
          <>
            <h1 className="pantalla__titulo">Esta invitación ya se usó</h1>
            <Boton variante="familia" onClick={() => ir("/cuenta/entrar")}>
              Entrar a mi cuenta
            </Boton>
          </>
        )}
        {inv && inv.estado === "invitado" && (
          <>
            <h1 className="pantalla__titulo" style={{ fontSize: 34 }}>
              Hola, {inv.nombreFamilia}.
            </h1>
            <TarjetaInvitacion inv={inv} />
            <AvisoError error={errorAceptar} />
            {puedeAceptarYa ? (
              <Boton
                variante="familia"
                disabled={aceptando}
                onClick={async () => {
                  setAceptando(true);
                  try {
                    usarCuenta(await aceptarInvitacion(codigo));
                    ir("/cuenta/encargo", { replace: true });
                  } catch (e) {
                    setErrorAceptar(aError(e));
                    setAceptando(false);
                  }
                }}
              >
                {aceptando ? "Aceptando…" : `Aceptar como ${cuenta?.usuario.nombre}`}
              </Boton>
            ) : (
              <>
                <Boton variante="familia" onClick={() => ir(`/cuenta/crear?invitacion=${codigo}`)}>
                  Crear mi cuenta
                </Boton>
                <Boton variante="secundario" onClick={() => ir(`/cuenta/entrar?invitacion=${codigo}`)}>
                  Ya tengo cuenta
                </Boton>
              </>
            )}
            <div className="marco__viaje-movil">
              <h2 className="marco__titulo">Con encargo vas a poder</h2>
              <ComoFunciona para="familia" de={inv.nombreHijo} />
            </div>
          </>
        )}
      </div>
    </MarcoCuenta>
  );
}
