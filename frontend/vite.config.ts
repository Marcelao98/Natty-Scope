import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Em produção o build vai para dentro do pacote Python (nattyscope/ui/web), servido pelo `nattyscope ui`.
// Em desenvolvimento (`npm run dev`) as chamadas /api vão para o servidor da Natty, que você abre com `nattyscope ui`:
//   VITE_ALVO=http://127.0.0.1:PORTA npm run dev   e depois abra  http://localhost:5173/?t=TOKEN
export default defineConfig({
  plugins: [react()],
  build: { outDir: '../nattyscope/ui/web', emptyOutDir: true },
  server: { proxy: { '/api': process.env.VITE_ALVO ?? 'http://127.0.0.1:8765' } },
  test: { environment: 'node' },
})
