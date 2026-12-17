/** Що ведучий може змінити в лобі й які є варіанти. */
export const RULE_OPTIONS = {
  /** Скільки триває погляд, у секундах. */
  lookSeconds: [10, 15, 20],
  /** Скільки часу на відновлення, у хвилинах. */
  rebuildMinutes: [2, 3, 4],
  /** Скільки в наборі предметів, яких у кімнаті не було. */
  extraItems: [4, 8],
  /** Скільки предметів за всю гру поставити правильно, щоб виграти й без викриття. */
  correctToWin: [10, 12, 14],
} as const

type Options = typeof RULE_OPTIONS
export type RuleId = keyof Options
export type Rules = { [Id in RuleId]: Options[Id][number] }

export const RULE_IDS = Object.keys(RULE_OPTIONS) as RuleId[]

export const DEFAULT_RULES: Rules = {
  lookSeconds: 15,
  rebuildMinutes: 3,
  extraItems: 8,
  correctToWin: 12,
}

/** Правила, які відрізняються від звичайних. */
export function getChangedRules(rules: Rules): RuleId[] {
  return RULE_IDS.filter((id) => rules[id] !== DEFAULT_RULES[id])
}
