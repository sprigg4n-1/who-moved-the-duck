import { describe, expect, it } from 'vitest'
import { isRudeName } from './names.ts'

describe('грубі нікнейми', () => {
  it('відсіює очевидне, зокрема з латинськими літерами й цифрами', () => {
    for (const name of ['Хуйло', 'xyйня', 'Fuck_you', 'sh1t', 'bl-ядь', 'Сука123']) expect(isRudeName(name)).toBe(true)
  })

  it('звичайні ніки пропускає', () => {
    for (const name of ['Кіт', 'Сова', 'Детектив_7', 'небагато', 'Ребус', 'Shadow', 'Мудрий', 'Курган']) {
      expect(isRudeName(name)).toBe(false)
    }
  })
})
