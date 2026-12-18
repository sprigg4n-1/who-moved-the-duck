import { texts } from '../i18n'
import { PrintIcon } from './PrintIcon'

/** Пояснення значка сліду біля імен: це не доказ, а який слід лишив би гравець. */
export function PrintLegend({ className = '' }: { className?: string }) {
  return (
    <p className={`text-center text-sm leading-tight text-balance ${className}`}>
      <PrintIcon print="small" isDecorative className="mr-1 size-4 align-[-3px]" />
      {texts.prints.legend}
    </p>
  )
}
