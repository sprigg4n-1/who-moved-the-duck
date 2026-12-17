import {
  DEFAULT_RULES,
  getChangedRules,
  RULE_IDS,
  RULE_OPTIONS,
  type RuleId,
  type Rules,
} from '@duck/shared'
import { useState } from 'react'
import { texts } from '../i18n'
import { Button } from './Button'
import { Dialog } from './Dialog'

const t = texts.roomRules

type OptionsProps = { id: RuleId; rules: Rules; onChange: (rules: Rules) => void }

/** Одне правило: назва й варіанти, з яких обрано один. */
function Options({ id, rules, onChange }: OptionsProps) {
  const labelId = `rule-${id}`
  return (
    <li role="group" aria-labelledby={labelId}>
      <p id={labelId} className="mb-1 font-bold short:mb-0.5">
        {t.names[id]}
      </p>
      <div className="flex gap-2">
        {RULE_OPTIONS[id].map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={rules[id] === value}
            onClick={() => onChange({ ...rules, [id]: value })}
            className="min-h-11 flex-1 cursor-pointer rounded-lg border-2 border-ink/20 bg-white font-bold tabular-nums short:min-h-9 aria-pressed:border-ink aria-pressed:bg-sticker"
          >
            {t.values[id](value)}
          </button>
        ))}
      </div>
    </li>
  )
}

type Props = {
  rules: Rules
  /** Якщо не передати, правила лише видно: змінює їх ведучий. */
  onChange?: (rules: Rules) => void
}

/** Правила кімнати: що в них змінено, а для ведучого ще й вікно з варіантами. */
export function RulesPicker({ rules, onChange }: Props) {
  const [isOpen, setIsOpen] = useState(false)
  const close = () => setIsOpen(false)
  const changed = getChangedRules(rules)
  const summary = changed.map((id) => t.short[id](rules[id])).join(', ')

  return (
    <div className="flex min-h-11 items-center gap-3 text-lg">
      <p className="leading-tight">
        {t.label}: <strong className={summary && 'text-base'}>{summary || t.usual}</strong>
      </p>
      {onChange && (
        <Button look="plain" onClick={() => setIsOpen(true)} className="min-h-11! px-4! text-base!">
          {texts.map.change}
        </Button>
      )}
      {onChange && isOpen && (
        <Dialog label={t.title} onCancel={close}>
          <h2 tabIndex={-1} className="text-2xl font-bold outline-none short:text-xl">
            {t.title}
          </h2>
          <p className="mb-4 leading-tight short:mb-2">{t.hint}</p>
          <ul className="flex flex-col gap-3 short:grid short:grid-cols-2 short:gap-x-4 short:gap-y-2">
            {RULE_IDS.map((id) => (
              <Options key={id} id={id} rules={rules} onChange={onChange} />
            ))}
          </ul>
          <div className="mt-5 flex gap-2 short:mt-3">
            <Button
              look="plain"
              disabled={changed.length === 0}
              onClick={() => onChange(DEFAULT_RULES)}
              className="flex-1 px-3!"
            >
              {t.reset}
            </Button>
            <Button onClick={close} className="flex-1 px-3!">
              {t.done}
            </Button>
          </div>
        </Dialog>
      )}
    </div>
  )
}
