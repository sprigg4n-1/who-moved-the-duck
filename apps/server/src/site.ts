import { existsSync, readdirSync, readFileSync } from 'node:fs'
import type { RequestListener } from 'node:http'
import { extname, join, relative, sep } from 'node:path'
import { gzipSync } from 'node:zlib'

const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
  '.xml': 'application/xml; charset=utf-8',
}

const COMPRESSED = new Set(['.css', '.html', '.js', '.json', '.svg', '.txt', '.xml'])

type File = { type: string; body: Buffer; gzip?: Buffer; cache: string }

function readFiles(folder: string): Map<string, File> {
  const files = new Map<string, File>()
  if (!existsSync(folder)) return files
  for (const entry of readdirSync(folder, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile()) continue
    const path = join(entry.parentPath, entry.name)
    const url = `/${relative(folder, path).split(sep).join('/')}`
    const extension = extname(entry.name)
    const body = readFileSync(path)
    files.set(url, {
      type: TYPES[extension] ?? 'application/octet-stream',
      body,
      gzip: COMPRESSED.has(extension) ? gzipSync(body) : undefined,
      // У назвах файлів з assets є хеш вмісту: змінився файл - змінилася й назва.
      cache: url.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache',
    })
  }
  return files
}

/**
 * Віддає зібраний клієнт. Усі файли читаємо один раз на старті, тому запит не
 * може дістати з диска нічого іншого. Адреси екранів, як-от /r/КОД, ведуть на
 * index.html. Під час розробки папки немає: сторінку віддає Vite.
 */
export type SiteOptions = {
  /** Головна адреса сайту, наприклад https://whomovedtheduck.com. */
  siteUrl?: string
  /** Старі адреси (як-от who-moved-the-duck.onrender.com): з них назавжди перенаправляємо на siteUrl. */
  oldHosts?: string[]
}

export function createSite(folder: string, { siteUrl, oldHosts = [] }: SiteOptions = {}): RequestListener {
  const files = readFiles(folder)
  const target = siteUrl?.replace(/\/$/, '')
  const moved = new Set(oldHosts.filter((host) => target && host !== new URL(target).host))

  return (request, response) => {
    // Одна адреса для пошуку: інакше Google бачить дві копії сайту.
    if (target && moved.has(String(request.headers.host))) {
      response.writeHead(301, { Location: target + (request.url ?? '/') }).end()
      return
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      response.writeHead(405).end()
      return
    }
    const path = (request.url ?? '/').split('?')[0]
    const file = files.get(path) ?? (extname(path) ? undefined : files.get('/index.html'))
    if (!file) {
      response.writeHead(404).end()
      return
    }
    const isCompressed = file.gzip && /\bgzip\b/.test(String(request.headers['accept-encoding']))
    const body = isCompressed ? file.gzip! : file.body
    response.writeHead(200, {
      'Content-Type': file.type,
      'Content-Length': body.length,
      'Cache-Control': file.cache,
      'X-Content-Type-Options': 'nosniff',
      Vary: 'Accept-Encoding',
      ...(isCompressed && { 'Content-Encoding': 'gzip' }),
      // Посилання на кімнату - одноразове запрошення, у пошуку йому не місце.
      ...(path.startsWith('/r/') && { 'X-Robots-Tag': 'noindex' }),
    })
    response.end(request.method === 'HEAD' ? undefined : body)
  }
}
