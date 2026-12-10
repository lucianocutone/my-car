import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/my-car/',
  plugins: [react()],
  build: { outDir: 'my-car' },
  server: { port: 5173 },
});
