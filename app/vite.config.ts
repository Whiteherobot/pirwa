import fs from 'node:fs'
import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin } from 'vite'

const raiz = fileURLToPath(new URL('..', import.meta.url))

/** Lee un archivo KEY=valor (si existe) y llena process.env sin pisar lo que ya hay. */
function cargarEnv(ruta: string) {
  if (!fs.existsSync(ruta)) return
  for (const linea of fs.readFileSync(ruta, 'utf8').split('\n')) {
    const m = /^([A-Z0-9_]+)=(.*)$/.exec(linea.trim())
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^"(.*)"$/, '$1')
  }
}

// En desarrollo, /api/* lo atiende Vite con los mismos archivos que las funciones de Vercel
// (api/<ruta>.ts exporta GET/POST que reciben un Request y devuelven un Response).
// Variables del servidor: app/.env.local (ElevenLabs), .env.local de la raíz (Neon, de
// `vercel env pull`) y scripts/.keys/servidor.env + grifo.secret (secretos locales).
function apiEnDesarrollo(env: Record<string, string>): Plugin {
  return {
    name: 'api-dev',
    configureServer(server) {
      Object.assign(process.env, env)
      cargarEnv(`${raiz}/.env.local`)
      cargarEnv(`${raiz}/scripts/.keys/servidor.env`)
      const grifo = `${raiz}/scripts/.keys/grifo.secret`
      if (!process.env.GRIFO_SECRET && fs.existsSync(grifo)) process.env.GRIFO_SECRET = fs.readFileSync(grifo, 'utf8').trim()

      server.middlewares.use('/api', async (req, res) => {
        const url = new URL(req.url ?? '/', 'http://localhost')
        const ruta = url.pathname.replace(/^\/+|\/+$/g, '')
        const archivo = `${raiz}/api/${ruta}.ts`
        if (!ruta || ruta.split('/').some((p) => p.startsWith('_') || p === '..') || !fs.existsSync(archivo)) {
          res.statusCode = 404
          return res.end()
        }
        try {
          const mod = (await server.ssrLoadModule(archivo)) as Record<string, (r: Request) => Promise<Response>>
          const manejar = mod[req.method ?? 'GET']
          if (!manejar) {
            res.statusCode = 405
            return res.end()
          }
          let cuerpo = ''
          for await (const parte of req) cuerpo += parte
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const r = await manejar(
            new Request(`http://localhost/api/${ruta}${url.search}`, {
              method: req.method,
              headers,
              body: req.method === 'GET' || req.method === 'HEAD' ? undefined : cuerpo,
            }),
          )
          res.statusCode = r.status
          r.headers.forEach((v, k) => res.setHeader(k, v))
          // En http://localhost la cookie "Secure" igual funciona en Chrome/Edge/Firefox.
          res.end(Buffer.from(await r.arrayBuffer()))
        } catch (e) {
          console.error(e)
          res.statusCode = 500
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ error: e instanceof Error ? e.message : String(e) }))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)), 'ELEVENLABS_')
  return {
    plugins: [react(), apiEnDesarrollo(env)],
    resolve: {
      alias: { '@sdk': fileURLToPath(new URL('../sdk/index.ts', import.meta.url)) },
      // ../sdk importa estos paquetes: que se resuelvan desde app/node_modules.
      dedupe: ['@solana/web3.js', '@anchor-lang/core', '@solana/spl-token', 'buffer'],
    },
    // La app importa ../sdk y ../api, que viven fuera de app/.
    server: { port: 5173, strictPort: true, fs: { allow: ['..'] } },
  }
})
