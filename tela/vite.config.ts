import path from "node:path"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import { viteSingleFile } from "vite-plugin-singlefile"
import { defineConfig } from "vite"

// Sai um index.html único na pasta de cima, que abre até com duplo clique.
// templates.js, produtos.js e nucleo.js ficam FORA do pacote: dá para editar template sem recompilar.
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: { alias: { "@": path.resolve(import.meta.dirname, "./src") } },
  build: { outDir: "dist", assetsInlineLimit: 100000000 },
})
