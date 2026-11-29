import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { devvit } from '@devvit/start/vite';

export default defineConfig({
  plugins: [
    react(),
    tailwind(),
    devvit({
      client: {
        build: {
          rollupOptions: {
            output: {
              // Hashed asset names make playtest uploads cache-proof inside Reddit's iframe.
              entryFileNames: 'assets/[name]-[hash].js',
              chunkFileNames: 'assets/[name]-[hash].js',
              assetFileNames: 'assets/[name]-[hash][extname]',
              sourcemapFileNames: 'assets/[name]-[hash].js.map',
            },
          },
        },
      },
    }),
  ],
});
