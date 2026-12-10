import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
// Build timestamp: 2026-02-05-v2
export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    // Force new hashes on each build
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        entryFileNames: `assets/[name]-[hash]-v2.js`,
        chunkFileNames: `assets/[name]-[hash]-v2.js`,
        assetFileNames: `assets/[name]-[hash]-v2.[ext]`,
        manualChunks(id) {
          if (id.includes('\0') || !id.includes('node_modules')) return;
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/') || id.includes('/node_modules/react-router')) return 'vendor-react';
          if (id.includes('/node_modules/framer-motion/')) return 'vendor-framer';
          if (id.includes('/node_modules/zustand/')) return 'vendor-state';
          if (id.includes('/node_modules/react-icons/')) return 'vendor-icons';
          if (id.includes('/node_modules/firebase/') || id.includes('/node_modules/@firebase/')) return 'vendor-firebase';
        },
      }
    }
  },
  server: {
    host: '0.0.0.0', // Listen on all network interfaces for global access
    port: 3000,
    proxy: {
      '/api': {
        target: process.env.VITE_API_URL || 'http://localhost:5001',
        changeOrigin: true,
      },
    },
  },
})
