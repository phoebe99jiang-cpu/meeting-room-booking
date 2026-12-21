import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { viteSingleFile } from 'vite-plugin-singlefile'
import { readFileSync } from 'node:fs'

export default defineConfig({
  base: './',
  plugins: [
    vue(),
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
