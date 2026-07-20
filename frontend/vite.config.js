import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Proxy API requests during development to avoid CORS and keep same-origin paths
    proxy: {
      '/upload': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/query': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/health': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      }
    }
  }
})