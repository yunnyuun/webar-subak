
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        detail: resolve(import.meta.dirname, 'detail.html'),
        ar: resolve(import.meta.dirname, 'ar.html'),
        camera: resolve(import.meta.dirname, 'camera.html'),
        viewer: resolve(import.meta.dirname, 'viewer.html')
      }
    }
  },

  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'bitter-spies-sink.loca.lt'
    ]
  }
})
