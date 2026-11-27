// Hijo · Entrar. En mock entra con la cuenta de demo. En devnet firma con Phantom
// o la billetera de prueba; si la cuenta no es el hijo de devnet.json muestra su
// dirección para que Michi la ponga como hijo. "Solo mirar" entra sin firmar.

import { useCallback, useState } from "react";
import { useNavigate } from "react-router";
import { DEVNET, type Billetera } from "@sdk";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { HAY_GOOGLE, useConectarPhantom } from "../../wallet/phantom";
import { crearBilleteraPrueba } from "../../wallet/prueba";
import { AvisoError, Boton, Pantalla } from "../../ui";

export default function EntrarHijo() {
  const { entrar } = useSesion();
  const ir = useNavigate();
  const [ajena, setAjena] = useState<string | null>(null);

  const entrarCon = useCallback(
    (b?: Billetera) => {
      if (b && !USAR_MOCK && b.publicKey !== DEVNET.hijo) return setAjena(b.publicKey);
      entrar("hijo", b);
      ir("/hijo", { replace: true });
    },
    [entrar, ir],
  );
  const { conectar, conectando, error } = useConectarPhantom("hijo", entrarCon);

  if (ajena) {
    return (
      <Pantalla>
        <h1 className="pantalla__titulo">Esta billetera no es la del encargo</h1>
        <p className="texto-2" style={{ margin: 0 }}>
          Para firmar como quien envía, la remesa de devnet tiene que estar a nombre de esta billetera:
        </p>
        <div className="tarjeta direccion" style={{ wordBreak: "break-all", fontSize: 15 }}>
          {ajena}
        </div>
        <Boton variante="secundario" onClick={() => navigator.clipboard.writeText(ajena)}>
          Copiar dirección
        </Boton>
        <Boton variante="borde" onClick={() => entrarCon()}>
          Solo mirar el panel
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
      <div style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "center", gap: 14 }}>
        <h1 className="pantalla__titulo" style={{ fontSize: 36 }}>
          Cuida a los tuyos desde lejos.
        </h1>
        <p className="texto-familia" style={{ margin: 0 }}>
          Entra para mandar plata a tu familia en Ecuador y ver en qué se usa.
        </p>
      </div>
      <AvisoError error={error} />
      {USAR_MOCK ? (
        <Boton variante="pollar" style={{ minHeight: 60 }} onClick={() => entrarCon()}>
          Seguir con Google
        </Boton>
      ) : (
        <>
          {HAY_GOOGLE && (
            <Boton variante="pollar" style={{ minHeight: 60 }} disabled={conectando} onClick={() => conectar("google")}>
              Seguir con Google
            </Boton>
          )}
          <Boton variante="secundario" style={{ minHeight: 56 }} disabled={conectando} onClick={() => conectar("injected")}>
            {conectando ? "Conectando…" : "Conectar billetera (Phantom)"}
          </Boton>
          <Boton variante="borde" style={{ minHeight: 52, fontSize: 17 }} onClick={() => entrarCon()}>
            Solo mirar el panel
          </Boton>
          <button
            className="texto-2"
            style={{ background: "none", border: 0, textDecoration: "underline", cursor: "pointer", fontSize: 15 }}
            onClick={() => entrarCon(crearBilleteraPrueba("hijo"))}
          >
            Usar billetera de prueba (devnet)
          </button>
        </>
      )}
    </Pantalla>
  );
}
