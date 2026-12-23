import { randomBytes, scrypt, type ScryptOptions, timingSafeEqual } from 'node:crypto'

const KEY_LENGTH = 64
const SALT_LENGTH = 16
/** Параметри scrypt: N=2^14 бере 16 МБ пам'яті на спробу. Їх пишемо в хеш, тож потім можна посилити. */
const COST = 16_384
const BLOCK = 8
const PARALLEL = 1

function derive(password: string, salt: Buffer, options: ScryptOptions): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password.normalize('NFC'), salt, KEY_LENGTH, options, (error, key) => (error ? reject(error) : resolve(key)))
  })
}

/** Хеш у вигляді scrypt$N$r$p$сіль$ключ. Сам пароль ніде не зберігаємо. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(SALT_LENGTH)
  const key = await derive(password, salt, { N: COST, r: BLOCK, p: PARALLEL })
  return ['scrypt', COST, BLOCK, PARALLEL, salt.toString('base64'), key.toString('base64')].join('$')
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  const [kind, cost, block, parallel, salt, key] = hash.split('$')
  if (kind !== 'scrypt' || !salt || !key) return false
  const expected = Buffer.from(key, 'base64')
  const actual = await derive(password, Buffer.from(salt, 'base64'), {
    N: Number(cost),
    r: Number(block),
    p: Number(parallel),
  })
  return actual.length === expected.length && timingSafeEqual(actual, expected)
}

/** Готовий хеш, щоб перевірка неіснуючого гравця тривала стільки ж, скільки справжнього. */
export const DUMMY_HASH = await hashPassword(randomBytes(12).toString('hex'))
