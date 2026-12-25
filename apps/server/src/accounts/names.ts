/**
 * Нікнейм акаунта видно всім у таблиці рекордів, тож грубих туди не пускаємо.
 * Це простий фільтр за коренями слів, а не повна модерація: мета - відсіяти очевидне.
 */
const ROOTS = [
  // Українська й російська.
  'хуй', 'хуя', 'хує', 'хуе', 'хуї', 'пизд', 'пізд', 'бляд', 'блят', 'ебан', 'ебат', 'єбан', 'єбат', 'їбан',
  'уеб', 'заеб', 'наеб', 'муда', 'підор', 'пидор', 'пидар', 'залуп', 'шлюх', 'гандон', 'дроч', 'сучк', 'сука', 'курв',
  // Англійська.
  'fuck', 'shit', 'bitch', 'cunt', 'nigg', 'fagg', 'whore', 'slut', 'rape', 'hitler', 'nazi',
]

/** Латинські літери, схожі на кириличні, і цифри замість літер: «xyй», «p1zd». */
const LOOKALIKES: Record<string, string> = {
  a: 'а', b: 'б', c: 'с', e: 'е', h: 'н', i: 'і', k: 'к', l: 'л', m: 'м', o: 'о', p: 'р', t: 'т', x: 'х', y: 'у',
  '0': 'о', '3': 'з', '4': 'ч', '6': 'б',
}
const DIGITS: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's' }

const map = (text: string, table: Record<string, string>) => [...text].map((letter) => table[letter] ?? letter).join('')

export function isRudeName(name: string): boolean {
  const plain = name.normalize('NFC').toLowerCase().replace(/[_\-.\s]/g, '').replace(/ё/g, 'е')
  const variants = [plain, map(plain, LOOKALIKES), map(plain, DIGITS)]
  return variants.some((variant) => ROOTS.some((root) => variant.includes(root)))
}
