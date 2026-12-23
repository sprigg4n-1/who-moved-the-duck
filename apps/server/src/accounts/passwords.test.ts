import { describe, expect, it } from 'vitest'
import { hashPassword, verifyPassword } from './passwords.ts'
import { Limiter } from './Limiter.ts'
import { createTokens } from './tokens.ts'

const SECRET = 'x'.repeat(32)

describe('паролі', () => {
  it('хеш не містить пароля, той самий пароль дає різні хеші, перевірка працює', async () => {
    const first = await hashPassword('качка-1234')
    const second = await hashPassword('качка-1234')
    expect(first).not.toContain('качка')
    expect(first).not.toBe(second)
    expect(await verifyPassword('качка-1234', first)).toBe(true)
    expect(await verifyPassword('качка-1235', first)).toBe(false)
    expect(await verifyPassword('качка-1234', 'зіпсований')).toBe(false)
  })
})

describe('токени', () => {
  it('свій токен дає id, чужий, зіпсований і прострочений - null', async () => {
    const tokens = createTokens(SECRET)
    const token = await tokens.sign('abc')
    expect(await tokens.verify(token)).toBe('abc')
    expect(await createTokens('y'.repeat(32)).verify(token)).toBeNull()
    expect(await tokens.verify(`${token}x`)).toBeNull()
    const expired = await createTokens(SECRET, '-1s').sign('abc')
    expect(await tokens.verify(expired)).toBeNull()
  })

  it('не приймає токен без підпису (alg: none)', async () => {
    const tokens = createTokens(SECRET)
    const [, payload] = (await tokens.sign('abc')).split('.')
    const header = Buffer.from(JSON.stringify({ alg: 'none' })).toString('base64url')
    expect(await tokens.verify(`${header}.${payload}.`)).toBeNull()
  })
})

describe('Limiter', () => {
  it('блокує після max спроб і відпускає, коли минув проміжок', () => {
    let time = 0
    const limiter = new Limiter(2, 1_000, () => time)
    limiter.count('a')
    expect(limiter.isBlocked('a')).toBe(false)
    limiter.count('a')
    expect(limiter.isBlocked('a')).toBe(true)
    expect(limiter.isBlocked('b')).toBe(false)
    time = 1_000
    expect(limiter.isBlocked('a')).toBe(false)
    limiter.count('a')
    limiter.reset('a')
    expect(limiter.isBlocked('a')).toBe(false)
  })
})
