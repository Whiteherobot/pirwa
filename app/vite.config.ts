import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import { generarVoz } from '../api/_elevenlabs.ts'

// En desarrollo, /api/tts lo atiende Vite con la misma lógica que la función de Vercel.
// La clave sale de app/.env.local (ELEVENLABS_API_KEY, sin VITE_: no llega al navegador).
function vozEnDesarrollo(env: Record<string, string>): Plugin {
  return {
    name: 'voz-elevenlabs-dev',
    configureServer(server) {
      server.middlewares.use('/api/tts', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          return res.end()
        }
        let cuerpo = ''
        for await (const parte of req) cuerpo += parte
        let texto: unknown
        try {
          texto = JSON.parse(cuerpo).texto
        } catch {
          texto = undefined
        }
        const r = await generarVoz(texto, { apiKey: env.ELEVENLABS_API_KEY, voiceId: env.ELEVENLABS_VOICE_ID })
        if (!r.ok) {
          res.statusCode = r.estado
          res.setHeader('Content-Type', 'application/json')
          return res.end(JSON.stringify({ error: r.mensaje }))
        }
        res.setHeader('Content-Type', 'audio/mpeg')
        res.end(Buffer.from(r.audio))
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'ELEVENLABS_')
  return {
    plugins: [react(), vozEnDesarrollo(env)],
    resolve: {
      alias: { '@sdk': fileURLToPath(new URL('../sdk/index.ts', import.meta.url)) },
      // ../sdk importa estos paquetes: que se resuelvan desde app/node_modules.
      dedupe: ['@solana/web3.js', '@anchor-lang/core', '@solana/spl-token', 'buffer'],
    },
    // La app importa ../sdk y ../api, que viven fuera de app/.
    server: { port: 5173, strictPort: true, fs: { allow: ['..'] } },
  }
})
