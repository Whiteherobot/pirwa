// Función de Vercel: POST /api/tts  { "texto": "Va a pagar cinco dólares..." }  →  audio/mpeg
// Variables de entorno en Vercel: ELEVENLABS_API_KEY (obligatoria) y ELEVENLABS_VOICE_ID (opcional).

import { generarVoz } from "./_elevenlabs.js";

export async function POST(req: Request): Promise<Response> {
  let texto: unknown;
  try {
    texto = ((await req.json()) as { texto?: unknown }).texto;
  } catch {
    return Response.json({ error: "El cuerpo tiene que ser JSON: { texto }" }, { status: 400 });
  }
  const r = await generarVoz(texto, {
    apiKey: process.env.ELEVENLABS_API_KEY,
    voiceId: process.env.ELEVENLABS_VOICE_ID,
  });
  if (!r.ok) return Response.json({ error: r.mensaje }, { status: r.estado });
  return new Response(r.audio, {
    headers: { "Content-Type": "audio/mpeg", "Cache-Control": "public, max-age=86400" },
  });
}
