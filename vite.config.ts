import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Libraries change rarely: keep them in their own files so browsers keep them cached across deploys.
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/node_modules\/(@firebase\/auth|firebase\/auth)\//.test(id)) return 'firebase-auth';
          if (/node_modules\/(@firebase|firebase)\//.test(id)) return 'firebase';
          if (/node_modules\/(framer-motion|motion-dom|motion-utils)\//.test(id)) return 'motion';
          if (/node_modules\/(react|react-dom|scheduler|react-router|react-router-dom|@remix-run)\//.test(id)) return 'react';
        },
      },
    },
  },
})
