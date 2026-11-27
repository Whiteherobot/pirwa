// Mamá · Entrar con Google.
// - Mock: entra con la cuenta de demo.
// - Devnet: Phantom (Google si hay appId, o la extensión) o la billetera de prueba.
//   Si la cuenta no es la beneficiaria de la remesa en devnet.json, muestra su dirección
//   para que Michi corra  BENEFICIARIO=<dirección> yarn devnet:setup.

import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { DEVNET, type Billetera } from "@sdk";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { HAY_GOOGLE, useConectarPhantom } from "../../wallet/phantom";
import { crearBilleteraPrueba } from "../../wallet/prueba";
import { AvisoError, Boton, Monto, Pantalla } from "../../ui";

function BotonGoogle(props: { onClick: () => void; disabled?: boolean }) {
  return (
    <Boton variante="pollar" style={{ minHeight: 68, fontSize: 21, borderRadius: 18 }} {...props}>
      <span
        style={{
          width: 34,
          height: 34,
          borderRadius: "50%",
          background: "#fff",
          color: "var(--pollar)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontWeight: 800,
        }}
      >
        G
      </span>
      Entrar con Google
    </Boton>
  );
}

export default function EntrarMama() {
  const { cliente, entrar } = useSesion();
  const ir = useNavigate();
  const { datos: remesa } = useCarga(() => cliente.getRemesa(), [cliente]);
  const [ajena, setAjena] = useState<string | null>(null);
  const [copiado, setCopiado] = useState(false);

  const entrarCon = useCallback(
    (b: Billetera) => {
      if (b.publicKey !== DEVNET.beneficiario) return setAjena(b.publicKey);
      entrar("mama", b);
      ir("/mama", { replace: true });
    },
    [entrar, ir],
  );
  const { conectar, conectando, error } = useConectarPhantom("mama", entrarCon);

  if (ajena) {
    return (
      <Pantalla>
        <h1 className="pantalla__titulo">Esta cuenta todavía no tiene un encargo</h1>
        <p className="texto-familia" style={{ margin: 0 }}>
          Pásele esta dirección a Diego para que le arme el encargo:
        </p>
        <div className="tarjeta direccion" style={{ wordBreak: "break-all", fontSize: 15 }}>
          {ajena}
        </div>
        <Boton
          variante="secundario"
          onClick={async () => {
            await navigator.clipboard.writeText(ajena);
            setCopiado(true);
          }}
        >
          {copiado ? "Copiada" : "Copiar dirección"}
        </Boton>
        <p className="texto-2" style={{ margin: 0, fontSize: 14 }}>
          Equipo: <code>BENEFICIARIO={ajena.slice(0, 6)}… yarn devnet:setup</code> y recargar la app.
        </p>
        <Boton variante="borde" style={{ marginTop: "auto" }} onClick={() => setAjena(null)}>
          Volver
        </Boton>
      </Pantalla>
    );
  }

  return (
    <Pantalla>
      <div className="fila" style={{ justifyContent: "flex-start" }}>
        <span style={{ width: 34, height: 34, borderRadius: 10, background: "var(--accion)" }} />
        <span className="monto" style={{ fontSize: 22, fontStretch: "118%" }}>
          encargo
        </span>
      </div>
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 18 }}>
        <h1 className="pantalla__titulo" style={{ fontSize: 40 }}>
          Hola, Rosa.
        </h1>
        <p className="texto-familia" style={{ margin: 0, fontSize: 22 }}>
          Diego le mandó plata para la farmacia y la escuela.
        </p>
        {remesa && (
          <div className="fila" style={{ background: "var(--dinero-suave)", borderRadius: 18, padding: 18 }}>
            <span style={{ fontSize: 20, color: "var(--dinero-texto)" }}>Tiene para usar</span>
            <span style={{ color: "var(--dinero)", fontSize: 34 }}>
              <Monto valor={remesa.total - remesa.emergencia} corto tam="l" />
            </span>
          </div>
        )}
      </div>

      <AvisoError error={error} />

      {USAR_MOCK ? (
        <BotonGoogle
          onClick={() => {
            entrar("mama");
            ir("/mama", { replace: true });
          }}
        />
      ) : (
        <>
          {HAY_GOOGLE && <BotonGoogle disabled={conectando} onClick={() => conectar("google")} />}
          <Boton variante={HAY_GOOGLE ? "secundario" : "pollar"} style={{ minHeight: 60, fontSize: 19 }} disabled={conectando} onClick={() => conectar("injected")}>
            {conectando ? "Conectando…" : "Entrar con Phantom"}
          </Boton>
          <button
            className="texto-2"
            style={{ background: "none", border: 0, textDecoration: "underline", cursor: "pointer", fontSize: 15 }}
            onClick={() => entrarCon(crearBilleteraPrueba("mama"))}
          >
            Usar billetera de prueba (devnet)
          </button>
        </>
      )}
      <p style={{ margin: 0, fontSize: 17, textAlign: "center", color: "var(--texto-3)" }}>No tiene que crear claves.</p>
    </Pantalla>
  );
}
