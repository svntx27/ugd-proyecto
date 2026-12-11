import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import tailwindcss from '@tailwindcss/vite';
import node from '@astrojs/node';
import vercel from '@astrojs/vercel';

// Vercel inyecta automáticamente la variable de entorno VERCEL=1
const isVercel = !!process.env.VERCEL;

// https://astro.build/config
export default defineConfig({
  server: {
    port: 4321,
    host: true,
  },
  output: 'server',
  // Evita disparar SSR innecesario al pasar el mouse; solo precarga al iniciar el toque/clic en enlaces marcados
  prefetch: { prefetchAll: false, defaultStrategy: 'tap' },
  adapter: isVercel
    ? vercel()
    : node({
        mode: 'standalone',
      }),
  integrations: [react()],
  vite: {
    plugins: [tailwindcss()],
  },
});
