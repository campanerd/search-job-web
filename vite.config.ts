import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Endereço do back (repositório search-job). Use 127.0.0.1 e não localhost: no Windows,
// localhost pode demorar ~30 s. Para outra instância: VITE_API_TARGET=http://127.0.0.1:8799
const apiTarget = process.env.VITE_API_TARGET ?? 'http://127.0.0.1:8765'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      // O front chama /api/users e o back recebe /users. Assim não precisa de CORS,
      // e o prefixo não colide com as rotas das telas (/vagas, /perfis...).
      '/api': {
        target: apiTarget,
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/api/, ''),
        // O cookie de renovação do back tem Path=/auth. Sem esta troca o navegador, que vê o
        // endereço /api/auth/..., nunca o enviaria de volta.
        cookiePathRewrite: { '/auth': '/api/auth' },
      },
    },
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
    restoreMocks: true,
  },
})
