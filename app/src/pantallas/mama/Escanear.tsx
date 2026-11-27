// Mamá · Escanear QR. Usa la cámara trasera y jsQR; al leer un cobro válido
// pasa a Confirmar. "Simular escaneo" (solo en modo demo) abre una hoja con cobros de demo.

import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router";
import jsQR from "jsqr";
import { leerCobro, rutaConfirmar } from "../../lib/qr";
import { ESCANEOS_DEMO, MODO_DEMO } from "../../lib/demo";
import { Boton, Hoja, Iconos, Pantalla } from "../../ui";

type EstadoCamara = "iniciando" | "lista" | "sin_permiso" | "no_disponible";

export default function Escanear() {
  const ir = useNavigate();
  const video = useRef<HTMLVideoElement>(null);
  const [camara, setCamara] = useState<EstadoCamara>("iniciando");
  const [aviso, setAviso] = useState("");
  const [hoja, setHoja] = useState(false);

  useEffect(() => {
    let flujo: MediaStream | null = null;
    let cuadro = 0;
    let vivo = true;
    const lienzo = document.createElement("canvas");
    const ctx = lienzo.getContext("2d", { willReadFrequently: true });

    const leer = () => {
      const v = video.current;
      if (!vivo || !v || !ctx) return;
      if (v.readyState === v.HAVE_ENOUGH_DATA) {
        lienzo.width = v.videoWidth;
        lienzo.height = v.videoHeight;
        ctx.drawImage(v, 0, 0);
        const img = ctx.getImageData(0, 0, lienzo.width, lienzo.height);
        const qr = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
        if (qr) {
          const cobro = leerCobro(qr.data);
          if (cobro) return ir(rutaConfirmar(cobro), { replace: true });
          setAviso("Ese código no es de un comercio. Pruebe con el QR de la caja.");
        }
      }
      cuadro = requestAnimationFrame(leer);
    };

    (async () => {
      if (!navigator.mediaDevices?.getUserMedia) return setCamara("no_disponible");
      try {
        flujo = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" }, audio: false });
        if (!vivo) return flujo.getTracks().forEach((t) => t.stop());
        if (video.current) {
          video.current.srcObject = flujo;
          await video.current.play();
        }
        setCamara("lista");
        cuadro = requestAnimationFrame(leer);
      } catch (e) {
        setCamara(e instanceof DOMException && e.name === "NotAllowedError" ? "sin_permiso" : "no_disponible");
      }
    })();

    return () => {
      vivo = false;
      cancelAnimationFrame(cuadro);
      flujo?.getTracks().forEach((t) => t.stop());
    };
  }, [ir]);

  const textoVisor =
    camara === "sin_permiso"
      ? "Dé permiso a la cámara para escanear"
      : camara === "no_disponible"
        ? "No se pudo abrir la cámara"
        : camara === "iniciando"
          ? "Abriendo la cámara…"
          : null;

  return (
    <Pantalla tono="oscura">
      <button
        className="boton"
        style={{ width: "auto", alignSelf: "flex-start", background: "#2a2c33", color: "var(--fondo)", minHeight: 52, fontSize: 19 }}
        onClick={() => ir("/mama")}
      >
        {Iconos.volver}
        Volver
      </button>
      <h1 className="pantalla__titulo" style={{ fontSize: 32 }}>
        Apunte al código QR del comercio
      </h1>
      <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <div className="visor">
          <span className="visor__esquina" />
          <span className="visor__esquina" />
          <span className="visor__esquina" />
          <span className="visor__esquina" />
          <video ref={video} muted playsInline style={{ display: camara === "lista" ? "block" : "none" }} />
          {textoVisor && <span style={{ padding: "0 30px", fontSize: 17 }}>{textoVisor}</span>}
        </div>
      </div>
      <p style={{ margin: 0, fontSize: 19, textAlign: "center", color: "#d6d1c6" }}>
        {aviso || "El QR lo tiene el comercio en el mostrador o en su teléfono."}
      </p>
      {MODO_DEMO && (
        <button
          className="boton"
          style={{ minHeight: 60, fontSize: 19, background: "transparent", border: "2px solid #5e5b55", color: "var(--fondo)" }}
          onClick={() => setHoja(true)}
        >
          Simular escaneo (demo)
        </button>
      )}

      <Hoja abierta={hoja} alCerrar={() => setHoja(false)}>
        <b style={{ fontSize: 18 }}>¿Qué QR simulamos?</b>
        {ESCANEOS_DEMO.map((e) => (
          <Boton key={e.texto} variante="secundario" onClick={() => ir(rutaConfirmar(e.cobro), { replace: true })}>
            {e.texto}
          </Boton>
        ))}
      </Hoja>
    </Pantalla>
  );
}
