import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  site: 'https://johnsonchen3669.github.io',
  base: '/ai-todo-list',
  output: 'static',
  vite: {
    plugins: [tailwindcss()],
  },
});