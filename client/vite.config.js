import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // REST calls go through the dev server; Socket.io connects to the API directly
    // (see .env.development), because proxying WebSockets through Vite is unreliable.
    proxy: {
      '/api': { target: process.env.VITE_DEV_API_TARGET || 'http://localhost:5000', changeOrigin: true },
    },
  },
});
