import { useEffect, useState } from 'react'
import { texts } from '../i18n'
import { Button } from './Button'

/** navigator.clipboard є лише на https і localhost, тому для решти лишаємо старий спосіб. */
async function copy(text: string) {
  if (navigator.clipboard) return navigator.clipboard.writeText(text)
  const field = document.createElement('textarea')
  field.value = text
  document.body.append(field)
  field.select()
  document.execCommand('copy')
  field.remove()
}

export function CopyLink({ look, className = '' }: { look: 'main' | 'plain'; className?: string }) {
  const [isCopied, setIsCopied] = useState(false)

  useEffect(() => {
    if (!isCopied) return
    const timer = setTimeout(() => setIsCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [isCopied])

  return (
    <Button look={look} onClick={() => copy(location.href).then(() => setIsCopied(true))} className={className}>
      <span aria-live="polite">{isCopied ? texts.lobby.copied : texts.lobby.copyLink}</span>
    </Button>
  )
}
