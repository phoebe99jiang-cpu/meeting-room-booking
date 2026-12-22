import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

export default defineConfig({
  base: './',
  plugins: [
    react(),
    viteSingleFile(),
    {
      name: 'include-notices',
      transformIndexHtml(html) {
        const notices = readFileSync(new URL('./THIRD_PARTY_NOTICES.txt', import.meta.url), 'utf8')
        return html.replace('</body>', () => '<!--\n' + notices.replaceAll('--', '—') + '\n-->\n</body>')
      },
    },
  ],
})
