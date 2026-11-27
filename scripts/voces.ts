// Lista voces de ElevenLabs que hablan español, para elegir ELEVENLABS_VOICE_ID.
// Uso: ELEVENLABS_API_KEY=... yarn voces

const clave = process.env.ELEVENLABS_API_KEY;
if (!clave) {
  console.error("Falta ELEVENLABS_API_KEY.  Uso: ELEVENLABS_API_KEY=... yarn voces");
  process.exit(1);
}

interface Voz {
  voice_id: string;
  name: string;
  category?: string;
  labels?: Record<string, string>;
  verified_languages?: { language: string; accent?: string }[];
  preview_url?: string;
}

const r = await fetch("https://api.elevenlabs.io/v2/voices?page_size=100", { headers: { "xi-api-key": clave } });
if (!r.ok) {
  console.error(`ElevenLabs respondió ${r.status}: ${await r.text()}`);
  process.exit(1);
}
const { voices } = (await r.json()) as { voices: Voz[] };
const espanol = voices.filter(
  (v) => v.verified_languages?.some((l) => l.language === "es") || /spanish|españ|latin/i.test(JSON.stringify(v.labels ?? {})),
);
for (const v of espanol.length ? espanol : voices) {
  const acentos = v.verified_languages?.filter((l) => l.language === "es").map((l) => l.accent).filter(Boolean).join(", ");
  console.log(`${v.voice_id}  ${v.name.padEnd(22)} ${v.labels?.gender ?? ""} ${acentos || v.labels?.accent || ""}`);
  if (v.preview_url) console.log(`   escuchar: ${v.preview_url}`);
}
if (!espanol.length) console.log("\n(No se encontraron voces marcadas en español; arriba están todas. El modelo flash v2.5 igual habla español con cualquiera.)");
