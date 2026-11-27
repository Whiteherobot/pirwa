// Texto a voz con ElevenLabs. Lo usan la función de Vercel (api/tts.ts) y el servidor
// de desarrollo de Vite (app/vite.config.ts). La clave nunca llega al navegador.

export const MAX_CARACTERES = 300;
const MODELO = "eleven_flash_v2_5"; // ~100 ms, habla español
// Voz por defecto si no se define ELEVENLABS_VOICE_ID (multilingüe de la biblioteca de ElevenLabs).
const VOZ_POR_DEFECTO = "pNInz6obpgDQGcFmaJgB";

export interface ConfigVoz {
  apiKey?: string;
  voiceId?: string;
}

export type ResultadoVoz =
  | { ok: true; audio: ArrayBuffer }
  | { ok: false; estado: number; mensaje: string };

export async function generarVoz(texto: unknown, config: ConfigVoz): Promise<ResultadoVoz> {
  if (!config.apiKey) return { ok: false, estado: 503, mensaje: "Falta ELEVENLABS_API_KEY en el servidor." };
  if (typeof texto !== "string" || !texto.trim()) return { ok: false, estado: 400, mensaje: "Falta el texto." };
  if (texto.length > MAX_CARACTERES) return { ok: false, estado: 413, mensaje: `Máximo ${MAX_CARACTERES} caracteres.` };

  const voz = config.voiceId || VOZ_POR_DEFECTO;
  const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voz}?output_format=mp3_22050_32`, {
    method: "POST",
    headers: { "xi-api-key": config.apiKey, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({ text: texto.trim(), model_id: MODELO, language_code: "es" }),
  });
  if (!r.ok) {
    const detalle = await r.text().catch(() => "");
    return { ok: false, estado: 502, mensaje: `ElevenLabs respondió ${r.status}: ${detalle.slice(0, 200)}` };
  }
  return { ok: true, audio: await r.arrayBuffer() };
}
