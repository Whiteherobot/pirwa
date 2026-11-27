// Piezas del lado del hijo: lista de recibos, aviso para firmar y QR.

import { useEffect, useState } from "react";
import { Link } from "react-router";
import QRCode from "qrcode";
import { BOLSILLOS, type Cliente, type Recibo } from "@sdk";
import { cuando, dinero } from "../../lib/formato";
import { USAR_MOCK, useSesion } from "../../lib/sesion";
import { useComercios } from "../../lib/useComercios";
import { NOMBRE_BOLSILLO } from "../../ui";

/** Estado del recibo en palabras: "por repartir", "Salud", "Escuela · Comida", "emergencia". */
export function estadoRecibo(r: Recibo): string {
  if (r.emergencia) return "emergencia · salud";
  if (r.estado === "por_repartir") return "por repartir";
  return BOLSILLOS.filter((b) => r.splits?.[b])
    .map((b) => NOMBRE_BOLSILLO[b])
    .join(" · ");
}

export function ListaRecibos({ cliente, recibos, nuevos }: { cliente: Cliente; recibos: Recibo[]; nuevos?: Set<string> }) {
  const comercio = useComercios(
    cliente,
    recibos.map((r) => r.comercio),
  );
  if (!recibos.length) return <p className="texto-2">Todavía no hay pagos.</p>;
  return (
    <div>
      {recibos.map((r) => (
        <Link key={r.id} to={`/hijo/recibos/${encodeURIComponent(r.id)}`} className={`movimiento ${nuevos?.has(r.id) ? "movimiento--nuevo" : ""}`}>
          <span>
            <b>{comercio(r.comercio)?.nombre ?? "Comercio"}</b>
            <br />
            <span className={r.emergencia ? "color-emergencia" : "texto-2"} style={{ fontSize: 15 }}>
              {cuando(r.fecha)} · {estadoRecibo(r)}
            </span>
          </span>
          <b className="monto" style={{ fontSize: 18 }}>
            {dinero(-r.monto)}
          </b>
        </Link>
      ))}
    </div>
  );
}

/** En devnet, las acciones del hijo necesitan su billetera. Devuelve null si ya puede firmar. */
export function PideBilletera() {
  const { billetera } = useSesion();
  if (USAR_MOCK || billetera) return null;
  return (
    <div className="cuadra cuadra--no">
      Para esto tienes que firmar con tu billetera. <Link to="/hijo/entrar">Entrar</Link>
    </div>
  );
}

export function CodigoQR({ texto, etiqueta }: { texto: string; etiqueta: string }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    QRCode.toDataURL(texto, { margin: 1, width: 264, color: { dark: "#17181C", light: "#FFFFFF" } }).then(setSrc, () => setSrc(""));
  }, [texto]);
  return src ? <img src={src} alt={etiqueta} /> : null;
}
