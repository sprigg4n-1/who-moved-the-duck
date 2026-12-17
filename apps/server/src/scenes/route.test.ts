import { PLACE_IDS, ROUNDS } from '@duck/shared'
import { expect, it } from 'vitest'
import { createRoute } from './route.ts'

const takeRounds = (next: () => string) => Array.from({ length: ROUNDS }, next)

it('обране місце лишається на всю гру', () => {
  expect(takeRounds(createRoute('cafe', (places) => places))).toEqual(['cafe', 'cafe', 'cafe'])
})

it('випадкове щораунду інше, у перемішаному порядку', () => {
  const route = createRoute('random', (places) => places.reverse())
  expect(takeRounds(route)).toEqual([...PLACE_IDS].reverse())
})
