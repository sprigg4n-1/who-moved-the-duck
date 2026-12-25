import type { ComponentProps } from 'react'
import { buttonClass, type ButtonLook } from './buttonClass'

type Props = ComponentProps<'button'> & {
  /** main - головна дія екрана, plain - решта. */
  look?: ButtonLook
}

export function Button({ look = 'main', className = '', ...props }: Props) {
  return <button type="button" data-button={look} className={`${buttonClass(look)} ${className}`} {...props} />
}
