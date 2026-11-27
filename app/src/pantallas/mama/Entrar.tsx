// Mamá · Entrar con Google. En A3 entra con la cuenta de demo;
// el login real con Phantom (Google) se conecta en A4.

import { useNavigate } from "react-router";
import { useSesion } from "../../lib/sesion";
import { useCarga } from "../../lib/useCarga";
import { Boton, Monto, Pantalla } from "../../ui";

export default function EntrarMama() {
  const { cliente, entrar } = useSesion();
  const ir = useNavigate();
  const { datos: remesa } = useCarga(() => cliente.getRemesa(), [cliente]);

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
      <Boton
        variante="pollar"
        style={{ minHeight: 68, fontSize: 21, borderRadius: 18 }}
        onClick={() => {
          entrar("mama");
          ir("/mama");
        }}
      >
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
      <p style={{ margin: 0, fontSize: 17, textAlign: "center", color: "var(--texto-3)" }}>No tiene que crear claves.</p>
    </Pantalla>
  );
}
