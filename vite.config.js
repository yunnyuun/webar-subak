
import { defineConfig } from 'vite'
import { resolve } from 'node:path'

export default defineConfig({
  input: {
    main: resolve(import.meta.dirname, 'index.html'),
    detail: resolve(import.meta.dirname, 'detail.html')
  },

  server: {
    host: '0.0.0.0',
    allowedHosts: [
      'bitter-spies-sink.loca.lt'
    ]
  }
})
