import { randomInt } from 'node:crypto'
import { CODE_ALPHABET, CODE_LENGTH } from '@duck/shared'

/** Випадковий код, якого ще немає серед зайнятих. */
export function createCode(isTaken: (code: string) => boolean): string {
  let code: string
  do {
    code = Array.from({ length: CODE_LENGTH }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)])
      .join('')
  } while (isTaken(code))
  return code
}
