// Lee el texto en voz alta al entrar a la pantalla y deja un botón para repetirlo.
// Pensado para la mamá: confirma de oído cuánto paga y a quién.

import { useEffect, useState } from "react";
import { callar, hablar, type FuenteVoz } from "../../lib/voz";

export default function Voz({ texto }: { texto: string }) {
  const [fuente, setFuente] = useState<FuenteVoz | null>(null);

  useEffect(() => {
    let vigente = true;
    hablar(texto).then((f) => vigente && setFuente(f));
    return () => {
      vigente = false;
      callar();
    };
  }, [texto]);

  return (
    <button type="button" className="boton-voz" onClick={() => hablar(texto).then(setFuente)} aria-label="Escuchar de nuevo">
      <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M11 5 6 9H3v6h3l5 4V5Z" />
        <path d="M15.5 8.5a5 5 0 0 1 0 7" />
        <path d="M18.5 5.5a9 9 0 0 1 0 13" />
      </svg>
      <span>Escuchar de nuevo</span>
      {fuente === "elevenlabs" && <small>voz de ElevenLabs</small>}
    </button>
  );
}
