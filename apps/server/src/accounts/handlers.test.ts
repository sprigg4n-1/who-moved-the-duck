import { createServer, type Server as HttpServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { ClientToServerEvents, ServerToClientEvents } from '@duck/shared'
import { Server } from 'socket.io'
import { io as connect, type Socket } from 'socket.io-client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { GameServer } from '../rooms/handlers.ts'
import { type AccountOptions, registerAccounts } from './handlers.ts'
import { createMemoryStore, type MemoryStore } from './store.ts'
import { createTokens } from './tokens.ts'

type Client = Socket<ServerToClientEvents, ClientToServerEvents>

const KIT = { name: 'Кіт', password: 'мяу-мяу-мяу' }

let http: HttpServer
let io: GameServer
let store: MemoryStore
let clients: Client[] = []
let time = 0

async function start(options: Partial<AccountOptions> = {}) {
  http = createServer()
  io = new Server(http)
  store = createMemoryStore()
  registerAccounts(io, { store, tokens: createTokens('s'.repeat(32)), now: () => time, ...options })
  await new Promise<void>((resolve) => http.listen(0, resolve))
}

beforeEach(async () => {
  time = 0
  await start()
})

afterEach(async () => {
  for (const client of clients) client.disconnect()
  clients = []
  await io.close()
})

function createClient(): Client {
  const { port } = http.address() as AddressInfo
  const client: Client = connect(`http://localhost:${port}`, { transports: ['websocket'] })
  clients.push(client)
  return client
}

const register = (client: Client, data = KIT) => client.emitWithAck('account:register', data)
const login = (client: Client, data = KIT) => client.emitWithAck('account:login', data)

describe('акаунти', () => {
  it('реєстрація входить одразу, нікнейм не можна зайняти вдруге навіть іншими літерами', async () => {
    const result = await register(createClient())
    expect(result).toMatchObject({ ok: true, value: { account: { name: 'Кіт', avatar: null } } })
    expect(JSON.stringify(result)).not.toContain(KIT.password)
    expect(await register(createClient(), { ...KIT, name: 'кІТ' })).toEqual({ ok: false, error: 'taken' })
  })

  it('відкидає закороткий пароль, пробіли й задовгий нікнейм', async () => {
    const client = createClient()
    for (const data of [
      { name: 'Кіт', password: 'коротко' },
      { name: 'Рудий кіт', password: KIT.password },
      { name: 'Дуже-довгий-нік', password: KIT.password },
    ]) {
      expect(await register(client, data)).toEqual({ ok: false, error: 'invalid' })
    }
  })

  it('вхід: правильний пароль пускає, неправильний і неіснуючий нікнейм - однаково wrong', async () => {
    await register(createClient())
    const client = createClient()
    expect(await login(client, { ...KIT, password: 'не-той-пароль' })).toEqual({ ok: false, error: 'wrong' })
    expect(await login(client, { ...KIT, name: 'Пес' })).toEqual({ ok: false, error: 'wrong' })
    expect(await login(client, { ...KIT, name: 'кіт' })).toMatchObject({ ok: true, value: { account: { name: 'Кіт' } } })
  })

  it('токен повертає в акаунт після перезавантаження, підроблений - ні', async () => {
    const result = await register(createClient())
    if (!result.ok) throw new Error(result.error)
    const client = createClient()
    expect(await client.emitWithAck('account:resume', { token: result.value.token })).toMatchObject({
      ok: true,
      value: { name: 'Кіт' },
    })
    expect(await client.emitWithAck('account:resume', { token: `${result.value.token}x` })).toEqual({
      ok: false,
      error: 'wrong',
    })
  })

  it('забагато невдалих спроб на один нікнейм - limited, навіть із правильним паролем, поки не мине хвилина', async () => {
    await register(createClient())
    const client = createClient()
    for (let i = 0; i < 5; i++) await login(client, { ...KIT, password: 'не-той-пароль' })
    expect(await login(client)).toEqual({ ok: false, error: 'limited' })
    time = 60_000
    expect(await login(client)).toMatchObject({ ok: true })
  })

  it('аватар запам\'ятовується, видалення вимагає пароль і стирає акаунт', async () => {
    const client = createClient()
    const result = await register(client)
    if (!result.ok) throw new Error(result.error)
    client.emit('account:avatar', { avatar: 'owl' })
    expect(await login(createClient())).toMatchObject({ ok: true, value: { account: { avatar: 'owl' } } })

    expect(await client.emitWithAck('account:delete', { password: 'не-той-пароль' })).toEqual({ ok: false, error: 'wrong' })
    expect(await client.emitWithAck('account:delete', { password: KIT.password })).toEqual({ ok: true, value: null })
    expect(await store.findByName('Кіт')).toBeNull()
    expect(await createClient().emitWithAck('account:resume', { token: result.value.token })).toEqual({
      ok: false,
      error: 'wrong',
    })
  })

  it('вхід повертає рекорд соло, а видалення стирає й історію', async () => {
    const result = await register(createClient())
    if (!result.ok) throw new Error(result.error)
    const { id } = result.value.account
    expect(result.value.account.soloBest).toBe(0)
    const solo = { at: 'зараз', levels: 3, passed: 2, ending: 'over' } as const
    await store.saveSolo(id, { ...solo, score: 7 })
    await store.saveSolo(id, { ...solo, score: 12 })
    expect(await login(createClient())).toMatchObject({ ok: true, value: { account: { soloBest: 12 } } })

    const client = createClient()
    await login(client)
    await client.emitWithAck('account:delete', { password: KIT.password })
    expect(store.saved.solos).toHaveLength(0)
  })

  it('після виходу видалити акаунт не можна', async () => {
    const client = createClient()
    await register(client)
    client.emit('account:logout')
    expect(await client.emitWithAck('account:delete', { password: KIT.password })).toEqual({ ok: false, error: 'invalid' })
  })

  it('без бази акаунти вимкнено, а збій бази - unavailable', async () => {
    await io.close()
    await start({ store: null })
    expect(await register(createClient())).toEqual({ ok: false, error: 'unavailable' })

    await io.close()
    const errors: unknown[] = []
    const broken = createMemoryStore()
    broken.findByName = () => Promise.reject(new Error('база спить'))
    await start({ store: broken, onError: (error) => errors.push(error) })
    expect(await login(createClient())).toEqual({ ok: false, error: 'unavailable' })
    expect(errors).toHaveLength(1)
  })
})
