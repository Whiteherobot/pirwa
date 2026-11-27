// Voz para la mamá: le lee en voz alta el pago antes y después de pagar.
// Usa ElevenLabs a través de /api/tts (la clave vive en el servidor). Si no está disponible
// (sin clave, sin red), usa la voz del navegador para que la demo nunca quede muda.

export type FuenteVoz = "elevenlabs" | "navegador";

const UNIDADES = ["", "uno", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez",
  "once", "doce", "trece", "catorce", "quince", "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte",
  "veintiuno", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis", "veintisiete", "veintiocho", "veintinueve"];
const DECENAS = ["", "", "", "treinta", "cuarenta", "cincuenta", "sesenta", "setenta", "ochenta", "noventa"];
const CENTENAS = ["", "ciento", "doscientos", "trescientos", "cuatrocientos", "quinientos", "seiscientos",
  "setecientos", "ochocientos", "novecientos"];

function menorDeMil(n: number): string {
  if (n === 0) return "";
  if (n === 100) return "cien";
  const c = Math.floor(n / 100);
  const resto = n % 100;
  let texto = "";
  if (resto < 30) texto = UNIDADES[resto];
  else {
    const d = Math.floor(resto / 10);
    const u = resto % 10;
    texto = DECENAS[d] + (u ? ` y ${UNIDADES[u]}` : "");
  }
  return [CENTENAS[c], texto].filter(Boolean).join(" ");
}

/** "uno" delante de un sustantivo: "un", "veintiún", "treinta y un". */
const apocopar = (s: string) => s.replace(/veintiuno$/, "veintiún").replace(/(^|\s)uno$/, "$1un");

/** Número entero en palabras (hasta 999.999). */
export function enPalabras(n: number): string {
  if (n === 0) return "cero";
  const miles = Math.floor(n / 1000);
  const resto = n % 1000;
  const partes: string[] = [];
  if (miles) partes.push(miles === 1 ? "mil" : `${apocopar(menorDeMil(miles))} mil`);
  if (resto) partes.push(menorDeMil(resto));
  return partes.join(" ");
}

/** 5_200_000n → "cinco dólares con veinte centavos" */
export function montoEnPalabras(microUsdc: bigint): string {
  const centavosTotales = Number((microUsdc + 5_000n) / 10_000n);
  const dolares = Math.floor(centavosTotales / 100);
  const centavos = centavosTotales % 100;
  const parteDolares = dolares === 1 ? "un dólar" : `${apocopar(enPalabras(dolares))} dólares`;
  if (!centavos) return parteDolares;
  const parteCentavos = centavos === 1 ? "un centavo" : `${apocopar(enPalabras(centavos))} centavos`;
  return dolares ? `${parteDolares} con ${parteCentavos}` : parteCentavos;
}

const cache = new Map<string, string>(); // texto → URL del audio
let actual: HTMLAudioElement | null = null;
// Cada pedido de voz toma un turno; si llega otro (o se calla) mientras se baja el audio,
// el anterior ya no suena. Evita frases repetidas o encimadas.
let turno = 0;

function callar() {
  turno++;
  actual?.pause();
  actual = null;
  if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
}

function vozDelNavegador(texto: string) {
  if (typeof speechSynthesis === "undefined") return;
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = "es-EC";
  u.rate = 0.95;
  const espanol = speechSynthesis.getVoices().find((v) => v.lang.startsWith("es"));
  if (espanol) u.voice = espanol;
  speechSynthesis.speak(u);
}

/** Lee el texto en voz alta. Devuelve qué voz se usó. */
export async function hablar(texto: string): Promise<FuenteVoz> {
  callar();
  const mio = turno;
  try {
    let url = cache.get(texto);
    if (!url) {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ texto }),
      });
      if (!r.ok || !r.headers.get("content-type")?.includes("audio")) throw new Error(`tts ${r.status}`);
      url = URL.createObjectURL(await r.blob());
      cache.set(texto, url);
    }
    if (mio !== turno) return "elevenlabs";
    actual = new Audio(url);
    await actual.play();
    return "elevenlabs";
  } catch {
    if (mio === turno) vozDelNavegador(texto);
    return "navegador";
  }
}

export { callar };
