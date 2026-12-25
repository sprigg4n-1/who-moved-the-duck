import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createServer, request, type RequestListener, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createSite } from './site.ts'

let root: string
let server: Server
let address: string

const start = async (listener: RequestListener) => {
  const http = createServer(listener)
  await new Promise<void>((resolve) => http.listen(0, resolve))
  return http
}

beforeAll(async () => {
  root = mkdtempSync(join(tmpdir(), 'duck-site-'))
  mkdirSync(join(root, 'dist/assets'), { recursive: true })
  writeFileSync(join(root, 'dist/index.html'), '<p>гра</p>')
  writeFileSync(join(root, 'dist/assets/app-1a2b.js'), 'play()')
  writeFileSync(join(root, 'dist/robots.txt'), 'User-agent: *')
  writeFileSync(join(root, 'secret.txt'), 'таємниця')
  server = await start(createSite(join(root, 'dist')))
  address = `http://localhost:${(server.address() as AddressInfo).port}`
})

afterAll(() => {
  server.close()
  rmSync(root, { recursive: true })
})

describe('сайт', () => {
  it('віддає сторінку на головній і за посиланням на кімнату', async () => {
    for (const path of ['/', '/r/AB23', '/r/AB23?x=1']) {
      const response = await fetch(address + path)
      expect(response.headers.get('content-type')).toContain('text/html')
      expect(await response.text()).toBe('<p>гра</p>')
    }
  })

  it('кімнати не потрапляють у пошук, а головна й robots.txt - так', async () => {
    expect((await fetch(`${address}/r/AB23`)).headers.get('x-robots-tag')).toBe('noindex')
    expect((await fetch(`${address}/`)).headers.get('x-robots-tag')).toBeNull()
    const robots = await fetch(`${address}/robots.txt`)
    expect(robots.headers.get('content-type')).toContain('text/plain')
    expect(await robots.text()).toBe('User-agent: *')
  })

  it('файли з хешем у назві браузер може не питати знову', async () => {
    const response = await fetch(`${address}/assets/app-1a2b.js`)
    expect(await response.text()).toBe('play()')
    expect(response.headers.get('cache-control')).toContain('immutable')
  })

  it('немає файлу - 404, а не сторінка гри', async () => {
    expect((await fetch(`${address}/assets/old.js`)).status).toBe(404)
  })

  it('не віддає нічого поза папкою', async () => {
    for (const path of ['/%2e%2e/secret.txt', '/..%2fsecret.txt', '/assets/..%2f..%2fsecret.txt']) {
      expect((await fetch(address + path)).status).toBe(404)
    }
  })

  it('без зібраного клієнта не падає', async () => {
    const empty = await start(createSite(join(root, 'nothing')))
    const { port } = empty.address() as AddressInfo
    expect((await fetch(`http://localhost:${port}/`)).status).toBe(404)
    empty.close()
  })

  it('зі старої адреси назавжди перенаправляє на головну, зберігаючи шлях', async () => {
    const http = await start(
      createSite(join(root, 'dist'), { siteUrl: 'https://duck.example/', oldHosts: ['old.example', 'duck.example'] }),
    )
    const port = (http.address() as AddressInfo).port
    const ask = (host: string) =>
      new Promise<{ status?: number; location?: string }>((resolve) => {
        request({ port, path: '/r/AB23?x=1', headers: { host } }, (response) => {
          response.resume()
          resolve({ status: response.statusCode, location: response.headers.location })
        }).end()
      })
    expect(await ask('old.example')).toEqual({ status: 301, location: 'https://duck.example/r/AB23?x=1' })
    expect((await ask('duck.example')).status).toBe(200)
    expect((await ask(`localhost:${port}`)).status).toBe(200)
    http.close()
  })
})
