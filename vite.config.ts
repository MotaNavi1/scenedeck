import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'url';

// ВАЖНО: замени 'scenedeck' на точное имя твоего репозитория на GitHub,
// если оно отличается. Это нужно, чтобы GitHub Pages правильно
// подключал файлы (JS/CSS) из подпапки /имя-репозитория/.
export default defineConfig({
  base: '/scenedeck/',
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    target: 'esnext',
    sourcemap: false,
  },
});
