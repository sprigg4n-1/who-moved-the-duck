import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

/**
 * Адреса сайту для пошуку й карток посилань. Коли з'явиться свій домен,
 * досить задати SITE_URL під час збірки (на Render - у налаштуваннях).
 */
const SITE_URL = (process.env.SITE_URL ?? 'https://who-moved-the-duck.onrender.com').replace(/\/$/, '')

/** Сторінки, які варто показувати в пошуку. Кімнати (/r/КОД) - ні: це одноразові запрошення. */
const PAGES = ['/', '/privacy']

/** Підставляє адресу сайту в index.html і створює robots.txt та sitemap.xml. */
function site(): Plugin {
  return {
    name: 'duck-site',
    transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', SITE_URL),
    generateBundle() {
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nDisallow: /r/\nAllow: /\n\nSitemap: ${SITE_URL}/sitemap.xml\n`,
      })
      const urls = PAGES.map((page) => `  <url><loc>${SITE_URL}${page}</loc></url>`).join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
      })
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), site()],
  // Сервер гри. Через проксі телефон у тій самій мережі теж до нього дістане.
  server: {
    proxy: { '/socket.io': { target: 'http://localhost:3001', ws: true } },
  },
})
