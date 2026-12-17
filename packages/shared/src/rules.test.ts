import { expect, it } from 'vitest'
import { DEFAULT_RULES, getChangedRules, RULE_IDS, RULE_OPTIONS } from './rules.ts'

it('звичайні правила є серед варіантів', () => {
  for (const id of RULE_IDS) expect(RULE_OPTIONS[id]).toContain(DEFAULT_RULES[id])
})

it('знаходить лише змінені правила', () => {
  expect(getChangedRules(DEFAULT_RULES)).toEqual([])
  expect(getChangedRules({ ...DEFAULT_RULES, extraItems: 4 })).toEqual(['extraItems'])
})
