import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: { '@sdk': fileURLToPath(new URL('../sdk/index.ts', import.meta.url)) },
    // ../sdk importa estos paquetes: que se resuelvan desde app/node_modules.
    dedupe: ['@solana/web3.js', '@anchor-lang/core', '@solana/spl-token', 'buffer'],
  },
  // La app importa ../sdk, que vive fuera de app/.
  server: { port: 5173, strictPort: true, fs: { allow: ['..'] } },
})
