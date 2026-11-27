import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  // La app importa ../sdk, que vive fuera de app/.
  server: { port: 5173, strictPort: true, fs: { allow: ['..'] } },
})
