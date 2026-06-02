import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 1500,
    rollupOptions: {
      output: {
        manualChunks: {
          'vendor-react':  ['react', 'react-dom'],
          'vendor-gsap':   ['gsap', '@gsap/react'],
          'vendor-map':    ['leaflet'],
          'vendor-export': ['exceljs', 'jspdf', 'jspdf-autotable'],
          'vendor-misc':   ['dexie', 'qrcode.react', 'prop-types'],
        },
      },
    },
  },
})
