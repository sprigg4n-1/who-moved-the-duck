import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Сервер гри. Через проксі телефон у тій самій мережі теж до нього дістане.
  server: {
    proxy: { '/socket.io': { target: 'http://localhost:3001', ws: true } },
  },
})
