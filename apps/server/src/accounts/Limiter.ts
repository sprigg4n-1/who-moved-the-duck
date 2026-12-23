type Attempts = { count: number; since: number }

/** Скільки записів тримати, перш ніж прибрати застарілі. */
const PRUNE_AT = 10_000

/** Рахує спроби за ключем (адреса, нікнейм) і блокує, коли їх забагато за проміжок часу. */
export class Limiter {
  readonly #max: number
  readonly #windowMs: number
  readonly #now: () => number
  readonly #attempts = new Map<string, Attempts>()

  constructor(max: number, windowMs: number, now: () => number = Date.now) {
    this.#max = max
    this.#windowMs = windowMs
    this.#now = now
  }

  isBlocked(key: string): boolean {
    const attempts = this.#current(key)
    return attempts !== undefined && attempts.count >= this.#max
  }

  count(key: string): void {
    if (this.#attempts.size >= PRUNE_AT) this.#prune()
    const attempts = this.#current(key)
    if (attempts) attempts.count++
    else this.#attempts.set(key, { count: 1, since: this.#now() })
  }

  reset(key: string): void {
    this.#attempts.delete(key)
  }

  #current(key: string): Attempts | undefined {
    const attempts = this.#attempts.get(key)
    if (attempts && this.#now() - attempts.since >= this.#windowMs) {
      this.#attempts.delete(key)
      return undefined
    }
    return attempts
  }

  #prune(): void {
    for (const key of this.#attempts.keys()) this.#current(key)
  }
}
